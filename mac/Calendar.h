#import <Foundation/Foundation.h>

// Keeps a calendar named Paraplui in Calendar equal to a list of days. Nothing else in Calendar is read or changed.
// Each day is {key, title, start, end} with dates as YYYY-MM-DD. The answer is ok, denied or failed.
@interface CalendarSync : NSObject
- (void)show:(NSArray<NSDictionary *> *)days then:(void (^)(NSString *answer))then;
// What has to be done for the days there to become the wanted ones: {add, change, remove}.
+ (NSDictionary<NSString *, NSArray *> *)from:(NSArray<NSDictionary *> *)there to:(NSArray<NSDictionary *> *)wanted;
+ (NSArray<NSDictionary *> *)checked:(id)days;
@end
