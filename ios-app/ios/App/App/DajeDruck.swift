import UIKit
import WebKit
import Capacitor

/// Startet daje mit dem eigenen Plugin DajeDruck (die Bridge wird hier wie bei Capacitor üblich erzeugt).
class DajeBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(DajeDruckPlugin())
        // Wischen vom linken Rand = Zurück (wie in Safari). Die Web-App führt jede Ansicht als Verlaufseintrag
        // (portal/dist/verlauf.js, pushState/popstate); ohne diese Zeile gäbe es die Geste in der App nicht.
        bridge?.webView?.allowsBackForwardNavigationGestures = true
    }
}

/// window.print() tut in WKWebView nichts. Die Web-App ruft stattdessen (über ios-app/web/native.js)
/// DajeDruck.drucken() auf; das öffnet den iOS-Druckdialog mit der aktuellen Seite in der Druckansicht
/// (@media print der Web-App). Dort gibt es auch „Als PDF sichern“ bzw. „Teilen“.
@objc(DajeDruckPlugin)
public class DajeDruckPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DajeDruckPlugin"
    public let jsName = "DajeDruck"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "drucken", returnType: CAPPluginReturnPromise)
    ]

    @objc func drucken(_ call: CAPPluginCall) {
        let titel = call.getString("titel") ?? "daje"
        DispatchQueue.main.async { [weak self] in
            guard let webView = self?.bridge?.webView else {
                call.reject("Keine Webansicht")
                return
            }
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = titel
            let controller = UIPrintInteractionController.shared
            controller.printInfo = info
            controller.printFormatter = webView.viewPrintFormatter()
            let fertig: UIPrintInteractionController.CompletionHandler = { _, completed, error in
                if let error = error {
                    call.reject(error.localizedDescription)
                } else {
                    call.resolve(["gedruckt": completed])
                }
            }
            if UIDevice.current.userInterfaceIdiom == .pad, let view = self?.bridge?.viewController?.view {
                let mitte = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
                controller.present(from: mitte, in: view, animated: true, completionHandler: fertig)
            } else {
                controller.present(animated: true, completionHandler: fertig)
            }
        }
    }
}
