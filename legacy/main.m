#import <UIKit/UIKit.h>

@interface LegacyDelegate : UIResponder <UIApplicationDelegate, UIWebViewDelegate>
@property (nonatomic, strong) UIWindow *window;
@end

@implementation LegacyDelegate
- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)options {
    self.window = [[UIWindow alloc] initWithFrame:[UIScreen mainScreen].bounds];
    UIViewController *controller = [[UIViewController alloc] init];
    controller.edgesForExtendedLayout = UIRectEdgeNone;
    UIWebView *web = [[UIWebView alloc] initWithFrame:controller.view.bounds];
    web.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    web.delegate = self;
    [controller.view addSubview:web];
    self.window.rootViewController = controller;
    [self.window makeKeyAndVisible];
    NSURL *entry = [[NSBundle mainBundle] URLForResource:@"index" withExtension:@"html" subdirectory:@"Web"];
    if (entry) [web loadRequest:[NSURLRequest requestWithURL:entry]];
    return YES;
}

- (BOOL)webView:(UIWebView *)web shouldStartLoadWithRequest:(NSURLRequest *)request navigationType:(UIWebViewNavigationType)type {
    return request.URL.isFileURL;
}
@end

int main(int argc, char **argv) {
    @autoreleasepool {
        return UIApplicationMain(argc, argv, nil, NSStringFromClass([LegacyDelegate class]));
    }
}
