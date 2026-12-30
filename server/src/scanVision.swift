import Foundation
import Vision

// No files, network or suggested text. Each image is read independently.
func readLines(_ url: String) throws -> String {
    if url.isEmpty { return "" }
    guard let payload = url.split(separator: ",").last,
          let data = Data(base64Encoded: String(payload)) else { throw CocoaError(.fileReadCorruptFile) }
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false
    let languages = try request.supportedRecognitionLanguages()
    request.recognitionLanguages = ["en-US", "hi-IN"].filter { languages.contains($0) }
    try VNImageRequestHandler(data: data, options: [:]).perform([request])
    var lines = [String]()
    for result in request.results ?? [] {
        guard let best = result.topCandidates(1).first, best.confidence >= 0.85 else { return "" }
        lines.append(best.string)
    }
    return lines.joined(separator: "\n")
}

let data = FileHandle.standardInput.readDataToEndOfFile()
let scans = try JSONDecoder().decode([String].self, from: data)
guard let readings = try? scans.map(readLines) else { exit(1) }
FileHandle.standardOutput.write(try JSONEncoder().encode(readings))
