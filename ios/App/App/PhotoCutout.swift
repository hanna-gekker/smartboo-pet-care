// Photo cut-out: lifts the pet off the background of a photo, the way the Photos app does when you touch and hold
// a subject (Vision's foreground instance mask, iOS 17+). The app's own plugin, registered in AppViewController.
// Takes a photo as a data URL and gives back a PNG with a transparent background, cropped to the pet — or nothing
// when there is no subject in the photo, or on iOS 15–16. Nothing leaves the phone.

import Capacitor
import CoreImage
import PhotosUI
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

/// "Choose from library" / "Photo library": straight into the photo library with the system photo picker. A web file
/// input shows iOS's own menu first (Photo Library · Take Photo · Choose File), which asks the same question again.
/// The system picker runs outside the app, so it needs no access to the library: no permission prompt.
/// Gives back the picked photo as a JPEG data URL, or nothing when the picker was closed.
@objc(PhotoLibraryPlugin)
public class PhotoLibraryPlugin: CAPPlugin, CAPBridgedPlugin, PHPickerViewControllerDelegate {
    public let identifier = "PhotoLibraryPlugin"
    public let jsName = "PhotoLibrary"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "pick", returnType: CAPPluginReturnPromise),
    ]
    private var call: CAPPluginCall?

    @objc func pick(_ call: CAPPluginCall) {
        self.call = call
        DispatchQueue.main.async {
            var config = PHPickerConfiguration()
            config.filter = .images
            config.selectionLimit = 1
            let picker = PHPickerViewController(configuration: config)
            picker.delegate = self
            self.bridge?.viewController?.present(picker, animated: true)
        }
    }

    public func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        guard let call else { return }
        self.call = nil
        guard let item = results.first?.itemProvider, item.canLoadObject(ofClass: UIImage.self) else {
            call.resolve([:])
            return
        }
        item.loadObject(ofClass: UIImage.self) { object, _ in
            // Drawn upright and no bigger than 2400 px: enough for the cut-out and for reading a vet paper
            guard let image = object as? UIImage else { return call.resolve([:]) }
            let k = min(1, 2400 / max(image.size.width, image.size.height))
            let size = CGSize(width: image.size.width * k, height: image.size.height * k)
            let format = UIGraphicsImageRendererFormat()
            format.scale = 1
            let upright = UIGraphicsImageRenderer(size: size, format: format).image { _ in image.draw(in: CGRect(origin: .zero, size: size)) }
            guard let jpeg = upright.jpegData(compressionQuality: 0.9) else { return call.resolve([:]) }
            call.resolve(["image": "data:image/jpeg;base64," + jpeg.base64EncodedString()])
        }
    }
}

/// The app's bridge view controller: Capacitor's own, plus the app's local plugins.
class AppViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PhotoCutoutPlugin())
        bridge?.registerPluginInstance(PhotoLibraryPlugin())
    }
}
