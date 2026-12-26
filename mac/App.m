// A window of its own for the planner. The app starts the local server in the
// project folder it lies in, shows it, and stops it again when it quits.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <Security/Security.h>
#import <dlfcn.h>
#import "Calendar.h"

static NSString *const Home = @"http://127.0.0.1:8770/";
// The menus follow the language of the Mac. The page has a choice of its own.
static NSString *say(NSString *english, NSString *swedish) {
    return [NSLocale.preferredLanguages.firstObject hasPrefix:@"sv"] ? swedish : english;
}
static NSString *const Waiting = @"<meta charset=utf-8><body style='background:#f5f0e8;color:#1a1a1a;font:14px/1.6 -apple-system;display:grid;place-content:center;height:90vh;text-align:center'>%@<br><span style='color:#6b665f'>%@</span>";
static NSString *const Flush = @"return typeof flush==='function'?await flush():true";

@interface App : NSObject <NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandlerWithReply>
@property NSWindow *window;
@property WKWebView *web;
@property NSTask *server;
@property NSPipe *lifeline;
@property BOOL waiting;
@property CalendarSync *calendar;
@end

@implementation App

- (void)applicationDidFinishLaunching:(NSNotification *)note {
    WKWebViewConfiguration *setup = [WKWebViewConfiguration new];
    [setup.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"calendar"];
    self.web = [[WKWebView alloc] initWithFrame:NSZeroRect configuration:setup];
    self.web.UIDelegate = self;
    self.web.navigationDelegate = self;
    self.web.allowsBackForwardNavigationGestures = YES;
    self.web.underPageBackgroundColor = [NSColor colorWithRed:.96 green:.94 blue:.91 alpha:1];
    self.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0, 0, 1240, 860)
        styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable
        backing:NSBackingStoreBuffered defer:NO];
    self.window.title = @"Paraplui";
    self.window.appearance = [NSAppearance appearanceNamed:NSAppearanceNameAqua];
    self.window.minSize = NSMakeSize(420, 400);
    self.window.releasedWhenClosed = NO;
    self.window.contentView = self.web;
    [self.window center];
    self.window.frameAutosaveName = @"plan";
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
    [self connect:YES];
}

// The dates that the person has chosen under the cog. Calendar is not touched before that.
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message
                 replyHandler:(void (^)(id, NSString *))reply {
    if (!message.frameInfo.mainFrame || ![message.frameInfo.request.URL.absoluteString hasPrefix:Home]) { reply(nil, @"Not allowed"); return; }
    if (!self.calendar) self.calendar = [CalendarSync new];
    [self.calendar show:[CalendarSync checked:message.body] then:^(NSString *answer) { reply(answer, nil); }];
}

// The folder that the app lies in. macOS may run an app that was just downloaded from a hidden copy, and then knows where the real one is.
- (NSURL *)folder {
    NSURL *bundle = NSBundle.mainBundle.bundleURL;
    CFURLRef (*original)(CFURLRef, CFErrorRef *) = dlsym(RTLD_DEFAULT, "SecTranslocateCreateOriginalPathForURL");
    if (original && [bundle.path containsString:@"/AppTranslocation/"]) {
        CFURLRef real = original((__bridge CFURLRef)bundle, NULL);
        if (real) bundle = CFBridgingRelease(real);
    }
    return bundle.URLByDeletingLastPathComponent;
}

- (void)show { [self.web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:Home]]]; }

// Another window or an agent may already run the server. Then it is shared.
- (void)answers:(void (^)(BOOL))then {
    NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:[NSURL URLWithString:[Home stringByAppendingString:@"api/state"]]];
    request.timeoutInterval = 2;
    [[NSURLSession.sharedSession dataTaskWithRequest:request completionHandler:^(NSData *data, NSURLResponse *r, NSError *e) {
        id state = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
        BOOL ok = [state isKindOfClass:NSDictionary.class] && state[@"records"] != nil;
        dispatch_async(dispatch_get_main_queue(), ^{ then(ok); });
    }] resume];
}

- (void)connect:(BOOL)load {
    [self answers:^(BOOL ok) {
        if (!ok) [self start];
        else if (load) [self show];
    }];
}

- (void)start {
    if (self.waiting) return;
    if (!self.server.isRunning) {
        NSTask *task = [NSTask new];
        // The app that is downloaded has a Python of its own. One that was built from the code uses that of the Mac.
        NSString *own = [NSBundle.mainBundle.resourcePath stringByAppendingPathComponent:@"python/bin/python3"];
        BOOL has = [NSFileManager.defaultManager isExecutableFileAtPath:own];
        task.executableURL = [NSURL fileURLWithPath:has ? own : @"/usr/bin/python3"];
        // -B, since nothing may be written inside the app once it is signed.
        task.arguments = [has ? @[@"-B"] : @[] arrayByAddingObjectsFromArray:@[@"-m", @"organizer.server", @"--port", @"8770", @"--attached"]];
        task.currentDirectoryURL = self.folder;
        self.lifeline = [NSPipe pipe];
        task.standardInput = self.lifeline;
        NSError *error;
        if (![task launchAndReturnError:&error]) { [self fail:error.localizedDescription]; return; }
        self.server = task;
    }
    self.waiting = YES;
    [self wait:0];
}

// The first start waits until the question about access to Documents is answered.
- (void)wait:(int)tries {
    [self answers:^(BOOL ok) {
        if (ok || !self.server.isRunning) self.waiting = NO;
        if (ok) [self show];
        else if (!self.server.isRunning)
            [self fail:say(@"The app has to stay in its folder, and needs to read the folder Documents if it lies there. That is set under Privacy & Security in System Settings.",
                @"Appen ska ligga kvar i sin mapp, och behöver få läsa mappen Dokument om den ligger där. Det ställs in under Integritet och säkerhet i Systeminställningar.")];
        else {
            if (tries == 8) [self.web loadHTMLString:[NSString stringWithFormat:Waiting, say(@"Opening the plan …", @"Öppnar planen …"),
                say(@"Is macOS asking about the folder Documents? Choose Allow and it opens.", @"Frågar macOS om mappen Dokument? Välj Tillåt, så öppnas den.")] baseURL:nil];
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC / 4), dispatch_get_main_queue(), ^{ [self wait:tries + 1]; });
        }
    }];
}

- (void)fail:(NSString *)text {
    NSAlert *alert = [NSAlert new];
    alert.messageText = say(@"The plan could not be opened", @"Kunde inte öppna planen");
    alert.informativeText = text;
    [alert addButtonWithTitle:say(@"Try again", @"Försök igen")];
    [alert addButtonWithTitle:say(@"Quit", @"Avsluta")];
    if ([alert runModal] == NSAlertFirstButtonReturn) [self connect:YES];
    else [NSApp terminate:nil];
}

- (void)applicationDidBecomeActive:(NSNotification *)note { if (self.web.URL) [self connect:NO]; }
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app { return YES; }

// Save what was just typed before the server goes away.
- (void)flushThen:(void (^)(void))then {
    [self.web callAsyncJavaScript:Flush arguments:nil inFrame:nil inContentWorld:WKContentWorld.pageWorld
                completionHandler:^(id result, NSError *error) { then(); }];
}
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)app {
    if (!self.web.URL) return NSTerminateNow;
    __block BOOL answered = NO;
    void (^finish)(void) = ^{ if (!answered) { answered = YES; [app replyToApplicationShouldTerminate:YES]; } };
    [self flushThen:finish];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 3 * NSEC_PER_SEC), dispatch_get_main_queue(), finish);
    return NSTerminateLater;
}
- (void)applicationWillTerminate:(NSNotification *)note { [self.server terminate]; }

// Only the planner itself is shown here. Links and shared pages open in the browser, and the regular round in the program for it.
- (void)outside:(NSURL *)url {
    if (![@[@"http", @"https", @"claude", @"codex"] containsObject:url.scheme ?: @""]) return;
    if ([NSWorkspace.sharedWorkspace URLForApplicationToOpenURL:url]) { [NSWorkspace.sharedWorkspace openURL:url]; return; }
    NSAlert *alert = [NSAlert new];
    alert.messageText = [NSString stringWithFormat:say(@"There is no program for %@ on this Mac", @"Det finns inget program för %@ på den här datorn"), url.scheme.capitalizedString];
    [alert beginSheetModalForWindow:self.window completionHandler:nil];
}
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    NSURL *url = action.request.URL;
    BOOL own = [url.absoluteString hasPrefix:Home] && ![url.path hasPrefix:@"/shared/"];
    own = own || [url.scheme isEqual:@"about"];
    decide(own ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
    if (!own) [self outside:url];
}
- (WKWebView *)webView:(WKWebView *)view createWebViewWithConfiguration:(WKWebViewConfiguration *)configuration
   forNavigationAction:(WKNavigationAction *)action windowFeatures:(WKWindowFeatures *)features {
    [self outside:action.request.URL];
    return nil;
}
- (void)webView:(WKWebView *)view runJavaScriptConfirmPanelWithMessage:(NSString *)message initiatedByFrame:(WKFrameInfo *)frame completionHandler:(void (^)(BOOL))done {
    NSAlert *alert = [NSAlert new];
    alert.messageText = message;
    [alert addButtonWithTitle:@"OK"];
    [alert addButtonWithTitle:say(@"Cancel", @"Avbryt")];
    [alert beginSheetModalForWindow:self.window completionHandler:^(NSModalResponse answer) { done(answer == NSAlertFirstButtonReturn); }];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view { [self show]; }

- (void)reload:(id)sender { [self flushThen:^{ [self.web reload]; }]; }
- (void)back:(id)sender { [self.web goBack]; }
- (void)larger:(id)sender { self.web.pageZoom = MIN(2, self.web.pageZoom + .1); }
- (void)smaller:(id)sender { self.web.pageZoom = MAX(.6, self.web.pageZoom - .1); }
- (void)normal:(id)sender { self.web.pageZoom = 1; }
- (void)browser:(id)sender { [self outside:[NSURL URLWithString:Home]]; }
@end

static void addMenu(NSMenu *bar, NSString *title, NSArray<NSArray<NSString *> *> *items) {
    NSMenuItem *holder = [NSMenuItem new];
    holder.submenu = [[NSMenu alloc] initWithTitle:title];
    for (NSArray<NSString *> *item in items) {
        if (!item.count) [holder.submenu addItem:NSMenuItem.separatorItem];
        else [holder.submenu addItemWithTitle:item[0] action:NSSelectorFromString(item[1]) keyEquivalent:item[2]];
    }
    [bar addItem:holder];
}

int main(void) {
    @autoreleasepool {
        NSApplication *app = NSApplication.sharedApplication;
        App *delegate = [App new];
        app.delegate = delegate;
        app.activationPolicy = NSApplicationActivationPolicyRegular;
        NSMenu *bar = [NSMenu new];
        addMenu(bar, @"Paraplui", @[@[say(@"About Paraplui", @"Om Paraplui"), @"orderFrontStandardAboutPanel:", @""], @[],
            @[say(@"Hide Paraplui", @"Göm Paraplui"), @"hide:", @"h"], @[], @[say(@"Quit Paraplui", @"Avsluta Paraplui"), @"terminate:", @"q"]]);
        addMenu(bar, say(@"Edit", @"Redigera"), @[@[say(@"Undo", @"Ångra"), @"undo:", @"z"], @[say(@"Redo", @"Gör om"), @"redo:", @"Z"], @[], @[say(@"Cut", @"Klipp ut"), @"cut:", @"x"],
            @[say(@"Copy", @"Kopiera"), @"copy:", @"c"], @[say(@"Paste", @"Klistra in"), @"paste:", @"v"], @[say(@"Select All", @"Markera allt"), @"selectAll:", @"a"]]);
        addMenu(bar, say(@"View", @"Visa"), @[@[say(@"Back", @"Tillbaka"), @"back:", @"["], @[say(@"Reload", @"Ladda om"), @"reload:", @"r"], @[], @[say(@"Larger", @"Större"), @"larger:", @"+"],
            @[say(@"Smaller", @"Mindre"), @"smaller:", @"-"], @[say(@"Actual Size", @"Normal storlek"), @"normal:", @"0"], @[], @[say(@"Open in the Browser", @"Öppna i webbläsaren"), @"browser:", @""]]);
        addMenu(bar, say(@"Window", @"Fönster"), @[@[say(@"Minimise", @"Minimera"), @"performMiniaturize:", @"m"], @[say(@"Close", @"Stäng"), @"performClose:", @"w"]]);
        app.mainMenu = bar;
        [app run];
    }
    return 0;
}
