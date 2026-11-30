// Photo cut-out: lifts the pet off the background of a photo, the way the Photos app does when you touch and hold
// a subject (Vision's foreground instance mask, iOS 17+). The app's own plugin, registered in AppViewController.
// Takes a photo as a data URL and gives back a PNG with a transparent background, cropped to the pet — or nothing
// when there is no subject in the photo, or on iOS 15–16. Nothing leaves the phone.

import Capacitor
import CoreImage
import UIKit
import Vision

@objc(PhotoCutoutPlugin)
public class PhotoCutoutPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PhotoCutoutPlugin"
    public let jsName = "PhotoCutout"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "cutOut", returnType: CAPPluginReturnPromise),
    ]

    @objc func cutOut(_ call: CAPPluginCall) {
        guard let url = call.getString("image"),
              let comma = url.firstIndex(of: ","),
              let data = Data(base64Encoded: String(url[url.index(after: comma)...])),
              let picked = UIImage(data: data)
        else {
            call.reject("Not an image")
            return
        }
        guard #available(iOS 17.0, *) else {
            call.resolve([:])
            return
        }
        DispatchQueue.global(qos: .userInitiated).async {
            call.resolve(Self.cutOut(picked).map { ["image": "data:image/png;base64," + $0.base64EncodedString()] } ?? [:])
        }
    }

    @available(iOS 17.0, *)
    private static func cutOut(_ picked: UIImage) -> Data? {
        // Draw it upright first, so the mask and the picture agree whatever way the phone was held
        let upright = UIGraphicsImageRenderer(size: picked.size, format: { let f = UIGraphicsImageRendererFormat(); f.scale = 1; return f }()).image { _ in
            picked.draw(in: CGRect(origin: .zero, size: picked.size))
        }
        guard let cg = upright.cgImage else { return nil }
        let handler = VNImageRequestHandler(cgImage: cg, options: [:])
        let request = VNGenerateForegroundInstanceMaskRequest()
        do {
            try handler.perform([request])
            guard let result = request.results?.first, !result.allInstances.isEmpty else { return nil }
            let buffer = try result.generateMaskedImage(ofInstances: result.allInstances, from: handler, croppedToInstancesExtent: true)
            let image = CIImage(cvPixelBuffer: buffer)
            guard let out = CIContext().createCGImage(image, from: image.extent) else { return nil }
            return UIImage(cgImage: out).pngData()
        } catch {
            // The iOS Simulator can't run this model ("Could not create inference context"): the plain photo is kept
            return nil
        }
    }
}

/// The app's bridge view controller: Capacitor's own, plus the app's local plugins.
class AppViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PhotoCutoutPlugin())
    }
}
