import AppKit
import Foundation
import Vision

// Independent local macOS Vision reader.
// No files, network, or suggested text. Composites transparent PNGs onto white
// so dark-on-transparent exam scans are read reliably.
// Pass "--boxes" as argv[1] to receive structured lines with confidences & pixel boxes.

struct LineResult: Codable {
    let text: String
    let confidence: Double
    let box: [Double] // [x, y, w, h] in top-left pixel coordinates
}

struct ImageResult: Codable {
    let width: Int
    let height: Int
    let lines: [LineResult]
}

func compositeOnWhite(_ data: Data) -> (CGImage, Int, Int)? {
    guard let src = CGImageSourceCreateWithData(data as CFData, nil),
          let cg = CGImageSourceCreateImageAtIndex(src, 0, nil) else {
        return nil
    }
    let w = cg.width
    let h = cg.height
    guard w > 0, h > 0, w * h <= 16_000_000 else { return nil }
    let colorSpace = CGColorSpaceCreateDeviceRGB()
    guard let ctx = CGContext(
        data: nil,
        width: w,
        height: h,
        bitsPerComponent: 8,
        bytesPerRow: w * 4,
        space: colorSpace,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else {
        return (cg, w, h)
    }
    ctx.setFillColor(red: 1, green: 1, blue: 1, alpha: 1)
    ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
    ctx.draw(cg, in: CGRect(x: 0, y: 0, width: w, height: h))
    return (ctx.makeImage() ?? cg, w, h)
}

func recognize(_ url: String) throws -> ImageResult {
    if url.isEmpty { return ImageResult(width: 0, height: 0, lines: []) }
    guard let payload = url.split(separator: ",").last,
          let data = Data(base64Encoded: String(payload)),
          let (cg, w, h) = compositeOnWhite(data) else {
        throw CocoaError(.fileReadCorruptFile)
    }
    let request = VNRecognizeTextRequest()
    request.recognitionLevel = .accurate
    request.usesLanguageCorrection = false
    let languages = try request.supportedRecognitionLanguages()
    request.recognitionLanguages = ["en-US", "hi-IN"].filter { languages.contains($0) }
    try VNImageRequestHandler(cgImage: cg, options: [:]).perform([request])
    var lines = [LineResult]()
    for result in request.results ?? [] {
        guard let best = result.topCandidates(1).first else { continue }
        let bb = result.boundingBox
        let x = bb.origin.x * Double(w)
        let y = (1.0 - bb.origin.y - bb.size.height) * Double(h)
        let bw = bb.size.width * Double(w)
        let bh = bb.size.height * Double(h)
        lines.append(LineResult(
            text: best.string,
            confidence: Double(best.confidence),
            box: [x.rounded(), y.rounded(), bw.rounded(), bh.rounded()]
        ))
    }
    // Sort in reading order (top-to-bottom, grouping close y lines left-to-right).
    lines.sort {
        let midA = $0.box[1] + $0.box[3] / 2
        let midB = $1.box[1] + $1.box[3] / 2
        let threshold = min($0.box[3], $1.box[3]) * 0.55
        if abs(midA - midB) <= max(6.0, threshold) {
            return $0.box[0] < $1.box[0]
        }
        return $0.box[1] < $1.box[1]
    }
    return ImageResult(width: w, height: h, lines: lines)
}

let args = CommandLine.arguments
let wantBoxes = args.contains("--boxes")
let input = FileHandle.standardInput.readDataToEndOfFile()
let scans = try JSONDecoder().decode([String].self, from: input)
guard let results = try? scans.map(recognize) else { exit(1) }
if wantBoxes {
    FileHandle.standardOutput.write(try JSONEncoder().encode(results))
} else {
    let legacy = results.map { img -> String in
        if img.lines.isEmpty { return "" }
        if img.lines.contains(where: { $0.confidence < 0.85 }) { return "" }
        return img.lines.map { $0.text }.joined(separator: "\n")
    }
    FileHandle.standardOutput.write(try JSONEncoder().encode(legacy))
}
