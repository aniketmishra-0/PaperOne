import Flutter
import UIKit

class SceneDelegate: FlutterSceneDelegate {
  private var privacyOverlay: UIView?

  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    super.scene(scene, willConnectTo: session, options: connectionOptions)
    NotificationCenter.default.addObserver(
      self,
      selector: #selector(handleCaptureChange),
      name: UIScreen.capturedDidChangeNotification,
      object: nil
    )
    updatePrivacyOverlay()
  }

  override func sceneDidBecomeActive(_ scene: UIScene) {
    super.sceneDidBecomeActive(scene)
    updatePrivacyOverlay()
  }

  override func sceneDidDisconnect(_ scene: UIScene) {
    NotificationCenter.default.removeObserver(
      self,
      name: UIScreen.capturedDidChangeNotification,
      object: nil
    )
    privacyOverlay?.removeFromSuperview()
    privacyOverlay = nil
    super.sceneDidDisconnect(scene)
  }

  @objc private func handleCaptureChange() {
    DispatchQueue.main.async { [weak self] in
      self?.updatePrivacyOverlay()
    }
  }

  private func updatePrivacyOverlay() {
    guard let window = self.window else { return }
    let isCaptured = window.windowScene?.screen.isCaptured ?? false
    if isCaptured {
      if privacyOverlay == nil {
        let overlay = UIView(frame: window.bounds)
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        overlay.backgroundColor = UIColor(red: 0.10, green: 0.11, blue: 0.13, alpha: 0.96)
        let label = UILabel()
        label.text = "Screen Recording Blocked\nPaperOne Proctored Mode"
        label.textColor = .white
        label.numberOfLines = 2
        label.textAlignment = .center
        label.font = UIFont.boldSystemFont(ofSize: 18)
        label.translatesAutoresizingMaskIntoConstraints = false
        overlay.addSubview(label)
        NSLayoutConstraint.activate([
          label.centerXAnchor.constraint(equalTo: overlay.centerXAnchor),
          label.centerYAnchor.constraint(equalTo: overlay.centerYAnchor),
        ])
        privacyOverlay = overlay
      }
      privacyOverlay?.frame = window.bounds
      if privacyOverlay?.superview !== window {
        window.addSubview(privacyOverlay!)
      }
    } else {
      privacyOverlay?.removeFromSuperview()
    }
  }
}
