// Draws the app icon: an umbrella over the marks of the timeline. The handle is the golden line for today.
#import <Cocoa/Cocoa.h>

static void fill(int hex, NSBezierPath *path) {
    [[NSColor colorWithDeviceRed:(hex >> 16) / 255. green:(hex >> 8 & 255) / 255. blue:(hex & 255) / 255. alpha:1] setFill];
    [path fill];
}

int main(int argc, char **argv) {
    @autoreleasepool {
        NSBitmapImageRep *rep = [[NSBitmapImageRep alloc] initWithBitmapDataPlanes:NULL pixelsWide:1024 pixelsHigh:1024 bitsPerSample:8
            samplesPerPixel:4 hasAlpha:YES isPlanar:NO colorSpaceName:NSDeviceRGBColorSpace bytesPerRow:0 bitsPerPixel:0];
        NSGraphicsContext.currentContext = [NSGraphicsContext graphicsContextWithBitmapImageRep:rep];
        fill(0xf5f0e8, [NSBezierPath bezierPathWithRoundedRect:NSMakeRect(100, 100, 824, 824) xRadius:185 yRadius:185]);

        NSBezierPath *handle = [NSBezierPath bezierPath];
        [handle moveToPoint:NSMakePoint(512, 840)]; [handle lineToPoint:NSMakePoint(512, 270)];
        [handle appendBezierPathWithArcWithCenter:NSMakePoint(576, 270) radius:64 startAngle:180 endAngle:360 clockwise:NO];
        handle.lineWidth = 40; handle.lineCapStyle = NSLineCapStyleRound;
        [[NSColor colorWithDeviceRed:0xb9 / 255. green:0x8a / 255. blue:0x44 / 255. alpha:1] setStroke];
        [handle stroke];

        // Half a circle, with three arcs along the lower edge.
        NSBezierPath *cloth = [NSBezierPath bezierPath];
        [cloth moveToPoint:NSMakePoint(818, 490)];
        [cloth appendBezierPathWithArcWithCenter:NSMakePoint(512, 490) radius:306 startAngle:0 endAngle:180];
        for (int i = 0; i < 3; i++) {
            double x = 206 + i * 204;
            [cloth curveToPoint:NSMakePoint(x + 204, 490) controlPoint1:NSMakePoint(x + 50, 556) controlPoint2:NSMakePoint(x + 154, 556)];
        }
        [cloth closePath];
        fill(0x4d6785, cloth);

        NSBezierPath *due = [NSBezierPath bezierPath];
        [due moveToPoint:NSMakePoint(350, 454)]; [due lineToPoint:NSMakePoint(404, 400)];
        [due lineToPoint:NSMakePoint(350, 346)]; [due lineToPoint:NSMakePoint(296, 400)];
        [due closePath];
        fill(0x4d6785, due);
        fill(0x55775f, [NSBezierPath bezierPathWithOvalInRect:NSMakeRect(630, 356, 88, 88)]);
        [[rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}] writeToFile:@(argv[1]) atomically:YES];
    }
    return 0;
}
