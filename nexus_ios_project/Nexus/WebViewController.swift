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
    /// test mode only: a hidden window that tries other addresses, one after another
    private var probeView: WKWebView?
    private var probeBases: [URL]?
    private var probeResults: [String] = []
    private var probeTurn = 0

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
            if probeView == nil, probeBases == nil { probeOrigins() }
        case "nxProbe":
            probeResults.append((message.body as? String) ?? "{}")
            nextProbe()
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

    /// Test mode only: the same check at nexus://app/ (the app's address), nexus://localhost/, http://localhost/ and a
    /// file address, each on a blank page in a hidden window, so one build shows which addresses give the sign-in what it needs.
    private func probeOrigins() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(AppSchemeHandler(), forURLScheme: AppSchemeHandler.scheme)
        config.userContentController.add(WeakHandler(self), name: "nxProbe")
        config.websiteDataStore = .default()
        let v = WKWebView(frame: CGRect(x: 0, y: 0, width: 4, height: 4), configuration: config)
        v.isHidden = true
        view.addSubview(v)
        probeView = v
        probeBases = ["nexus://app/", "nexus://localhost/", "http://localhost/"].compactMap { URL(string: $0) } + [Bundle.main.bundleURL]
        nextProbe()
    }

    private func nextProbe() {
        guard let v = probeView, var bases = probeBases else { return }
        probeTurn += 1
        if bases.isEmpty {
            print("NEXUS_SELFTEST ORIGINS [\(probeResults.joined(separator: ","))]")
            v.removeFromSuperview()
            probeView = nil
            return
        }
        let base = bases.removeFirst()
        probeBases = bases
        let turn = probeTurn
        v.loadHTMLString(WebViewController.probePageHTML, baseURL: base)
        // a page that never answers is noted, and the next address is tried
        DispatchQueue.main.asyncAfter(deadline: .now() + 30) { [weak self] in
            guard let self = self, self.probeTurn == turn, self.probeView != nil else { return }
            self.probeResults.append("{\"href\":\"\(base.absoluteString)\",\"error\":\"no answer\"}")
            self.nextProbe()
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

    // What the sign-in needs from the web view (from 0.8): a secure context, the browser's own cryptography (PBKDF2,
    // AES-GCM, ECDSA P-256 with its keys exported and taken back) and the page's storage. Run once, in test mode only.
    static let probeJS = """
    (function(){if(window.__nxProbe)return;var o={done:false};window.__nxProbe=o;var c=window.crypto,s=c&&c.subtle;o.href=String(location.href).slice(0,40);o.secure=!!window.isSecureContext;o.subtle=!!s;try{localStorage.setItem('nexus-selftest','1');o.storage=localStorage.getItem('nexus-selftest')==='1';localStorage.removeItem('nexus-selftest');}catch(e){o.storage=false;}if(!s){o.done=true;return;}var te=new TextEncoder(),ad=te.encode('nexus-selftest'),iv=c.getRandomValues(new Uint8Array(12)),t0=Date.now();function seal(k){return s.encrypt({name:'AES-GCM',iv:iv,additionalData:ad},k,te.encode('sealed')).then(function(x){return s.decrypt({name:'AES-GCM',iv:iv,additionalData:ad},k,x);}).then(function(p){return new TextDecoder().decode(p)==='sealed';});}s.importKey('raw',te.encode('selftest passkey'),'PBKDF2',false,['deriveKey']).then(function(b){return s.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:c.getRandomValues(new Uint8Array(16)),iterations:100000},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}).then(function(k){o.ms=Date.now()-t0;return seal(k);}).then(function(v){o.aes=v;return s.importKey('raw',c.getRandomValues(new Uint8Array(32)),{name:'AES-GCM'},false,['encrypt','decrypt']).then(seal);}).then(function(v){o.raw=v;return s.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);}).then(function(kp){var m=te.encode('household');return s.sign({name:'ECDSA',hash:'SHA-256'},kp.privateKey,m).then(function(g){return s.verify({name:'ECDSA',hash:'SHA-256'},kp.publicKey,g,m);}).then(function(v){o.ecdsa=v;return s.exportKey('pkcs8',kp.privateKey);}).then(function(p8){o.pkcs8=p8.byteLength>0;return s.importKey('pkcs8',p8,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);}).then(function(){o.reimport=true;return s.exportKey('spki',kp.publicKey);}).then(function(sp){return s.importKey('spki',sp,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);}).then(function(){o.spki=true;});}).catch(function(e){o.error=String(e&&e.name||e)+': '+String(e&&e.message||'').slice(0,80);}).then(function(){o.done=true;});})();
    """

    static let selfTestJS = """
    (function(){setTimeout(function(){var r;try{r={title:document.title,sound:typeof window.NXSound!=="undefined",
    drawing:typeof window.NX3!=="undefined",app:window.__nexusApp||"",chars:document.documentElement.outerHTML.length,
    errors:(window.__nxErrors||[]).slice(0,3)};}catch(e){r={error:String(e)};}
    """ + probeJS + """
    var n=0;(function wait(){var o=window.__nxProbe||{};if(o.done||n++>100){r.crypto=o;
    window.webkit.messageHandlers.nxTest.postMessage(JSON.stringify(r));return;}setTimeout(wait,200);})();},3000);})();
    """

    /// The same check on a blank page at other addresses, in a hidden window: which addresses give the page what the sign-in needs.
    static let probePageHTML = """
    <!doctype html><meta charset="utf-8"><title>probe</title><script>
    """ + probeJS + """
    var n=0;(function wait(){var o=window.__nxProbe||{};if(o.done||n++>100){
    window.webkit.messageHandlers.nxProbe.postMessage(JSON.stringify(o));return;}setTimeout(wait,200);})();
    </script>
    """
}
