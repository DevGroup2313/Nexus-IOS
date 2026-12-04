// NEXUS  |  Copyright (c) 2026 Yannie D. Forest. All rights reserved.
// NO LICENCE IS GRANTED. See LICENCE.txt.
//
// The window Nexus runs in on iPhone and iPad. The whole app is the bundled
// page nexus.html, served from nexus://app/ (a private address of the app's
// own, so the page keeps its settings as it would on a web address). Nothing
// is fetched from the network, and the page is given nothing else.

import UIKit
import WebKit

/// Serves the app's bundled page at nexus://app/nexus.html, and nothing else.
final class AppSchemeHandler: NSObject, WKURLSchemeHandler {
    static let scheme = "nexus"

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let path = url.path
        guard path.isEmpty || path == "/" || path == "/nexus.html",
              let file = Bundle.main.url(forResource: "nexus", withExtension: "html"),
              let data = try? Data(contentsOf: file) else {
            task.didFailWithError(NSError(domain: NSURLErrorDomain, code: NSURLErrorFileDoesNotExist))
            return
        }
        let headers = ["Content-Type": "text/html; charset=utf-8",
                       "Content-Length": "\(data.count)",
                       "Cache-Control": "no-store"]
        guard let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) else {
            task.didFailWithError(NSError(domain: NSURLErrorDomain, code: NSURLErrorUnknown))
            return
        }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

/// Holds the window weakly for the page's messages, so the window is not kept alive by them.
final class WeakHandler: NSObject, WKScriptMessageHandler {
    private weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(uc, didReceive: message)
    }
}

final class WebViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var webView: WKWebView!
    /// the page's own day paper (#EEF2FB), shown while the page opens
    private let paper = UIColor(red: 0xEE / 255.0, green: 0xF2 / 255.0, blue: 0xFB / 255.0, alpha: 1)
    private let nightPaper = UIColor(red: 0x0B / 255.0, green: 0x10 / 255.0, blue: 0x1E / 255.0, alpha: 1)
    /// the page's theme, as it last said: dark text in the status bar by day, light at night
    private var darkPage = false
    /// the press felt under a finger (her words, 4 December 2026: "the buttons feel empty with no heavy press")
    private let tap = UIImpactFeedbackGenerator(style: .heavy)
    private var selfTestStarted = false

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(AppSchemeHandler(), forURLScheme: AppSchemeHandler.scheme)
        let uc = config.userContentController
        uc.addUserScript(WKUserScript(source: WebViewController.startJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        uc.add(WeakHandler(self), name: "nxTouch")
        uc.add(WeakHandler(self), name: "nxLook")
        uc.add(WeakHandler(self), name: "nxTest")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = .default()

        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = paper
        webView.scrollView.backgroundColor = paper
        webView.underPageBackgroundColor = paper
        // the owner's rule for every app in the family: no scroll bar is ever drawn; everything still scrolls
        webView.scrollView.showsVerticalScrollIndicator = false
        webView.scrollView.showsHorizontalScrollIndicator = false
        if #available(iOS 16.4, *) { webView.isInspectable = true }

        // The page keeps to the safe area (clear of the status bar, the camera and the home indicator); the space
        // round it takes the page's own colour, so nothing shows a seam.
        let root = UIView()
        root.backgroundColor = paper
        webView.translatesAutoresizingMaskIntoConstraints = false
        root.addSubview(webView)
        let safe = root.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: safe.topAnchor),
            webView.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
        ])
        view = root
        tap.prepare()
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        if let url = URL(string: "\(AppSchemeHandler.scheme)://app/nexus.html") {
            webView.load(URLRequest(url: url))
        }
    }

    override var preferredStatusBarStyle: UIStatusBarStyle { darkPage ? .lightContent : .darkContent }

    /// The page says its theme and its colour (a CSS rgb() string); the status bar's text and the colour round the
    /// page follow.
    func setAppearance(dark: Bool, back: String) {
        darkPage = dark
        let bg = WebViewController.color(back) ?? (dark ? nightPaper : paper)
        view.backgroundColor = bg
        webView.backgroundColor = bg
        webView.scrollView.backgroundColor = bg
        webView.underPageBackgroundColor = bg
        setNeedsStatusBarAppearanceUpdate()
    }

    /// "rgb(21, 16, 29)" or "rgba(21, 16, 29, 0.9)" to a colour; nil for anything else (a transparent colour included).
    static func color(_ css: String) -> UIColor? {
        guard css.hasPrefix("rgb") else { return nil }
        let nums = css.split(whereSeparator: { !"0123456789.".contains($0) }).compactMap { Double($0) }
        guard nums.count >= 3 else { return nil }
        let a = nums.count >= 4 ? nums[3] : 1
        guard a > 0.5 else { return nil }
        return UIColor(red: nums[0] / 255, green: nums[1] / 255, blue: nums[2] / 255, alpha: 1)
    }

    // MARK: the page's messages

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        switch message.name {
        case "nxTouch":
            tap.impactOccurred()
            tap.prepare()
        case "nxLook":
            if let d = message.body as? [String: Any] {
                setAppearance(dark: (d["dark"] as? Bool) ?? false, back: (d["bg"] as? String) ?? "")
            }
        case "nxTest":
            print("NEXUS_SELFTEST PAGE \(message.body)")
        default:
            break
        }
    }

    // MARK: navigation: the page stays in the app; a web link goes to Safari

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        let scheme = url.scheme?.lowercased() ?? ""
        if scheme == AppSchemeHandler.scheme || scheme == "about" || scheme == "blob" || scheme == "data" {
            decisionHandler(.allow)
            return
        }
        if scheme == "http" || scheme == "https" || scheme == "mailto" {
            UIApplication.shared.open(url)
        }
        decisionHandler(.cancel)
    }

    // a link the page opens in a new window goes to Safari; the page stays
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url, ["http", "https"].contains(url.scheme?.lowercased() ?? "") {
            UIApplication.shared.open(url)
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        // the cloud build starts the app in the iPhone simulator with -nexus_selftest: the page reports what it holds
        if ProcessInfo.processInfo.arguments.contains("-nexus_selftest"), !selfTestStarted {
            selfTestStarted = true
            webView.evaluateJavaScript(WebViewController.selfTestJS, completionHandler: nil)
        }
    }

    /// If the page's process is ever ended by the system (memory), bring it back.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.reload()
    }

    // MARK: alert, confirm and prompt from the page

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        present(a, animated: true)
    }

    // Given to the page before its own code runs: it is inside the Nexus app (so its sound leaves the sound session to
    // the app, and a press is felt through nxTouch), and it says its theme whenever it changes.
    static let startJS = """
    (function(){window.__nexusApp="ios";window.__nxErrors=[];
    window.addEventListener("error",function(e){try{if(window.__nxErrors.length<5)window.__nxErrors.push(String(e.message||e));}catch(x){}});
    function say(){try{var d=document.documentElement,b=document.body||d;window.webkit.messageHandlers.nxLook.postMessage(
    {dark:d.getAttribute("data-mode")==="night",bg:getComputedStyle(b).backgroundColor});}catch(x){}}
    function later(){say();setTimeout(say,700);}
    document.addEventListener("DOMContentLoaded",function(){later();
    try{new MutationObserver(later).observe(document.documentElement,{attributes:true,attributeFilter:["data-mode","data-pal"]});}catch(x){}});
    })();
    """

    static let selfTestJS = """
    (function(){setTimeout(function(){try{var r={title:document.title,sound:typeof window.NXSound!=="undefined",
    drawing:typeof window.NX3!=="undefined",app:window.__nexusApp||"",chars:document.documentElement.outerHTML.length,
    errors:(window.__nxErrors||[]).slice(0,3)};window.webkit.messageHandlers.nxTest.postMessage(JSON.stringify(r));}catch(e){
    window.webkit.messageHandlers.nxTest.postMessage(JSON.stringify({error:String(e)}));}},3000);})();
    """
}
