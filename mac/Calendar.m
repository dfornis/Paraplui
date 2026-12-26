#import "Calendar.h"
#import <AppKit/AppKit.h>
#import <EventKit/EventKit.h>

static NSString *const Name = @"Paraplui";
static NSString *const Kept = @"calendar";
static NSString *const Mark = @"paraplui:"; // The address of an event says which day in the plan it is.

@interface CalendarSync ()
@property EKEventStore *store;
@property NSDateFormatter *days;
@end

@implementation CalendarSync

- (instancetype)init {
    if ((self = [super init])) {
        self.store = [EKEventStore new];
        self.days = [NSDateFormatter new];
        self.days.locale = [NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
        self.days.dateFormat = @"yyyy-MM-dd";
    }
    return self;
}

// The list comes from the page. Anything that is not what it should be is left out.
+ (NSArray<NSDictionary *> *)checked:(id)days {
    NSMutableArray *list = [NSMutableArray new];
    if (![days isKindOfClass:NSArray.class]) return list;
    for (id day in days) {
        if (![day isKindOfClass:NSDictionary.class]) continue;
        NSMutableDictionary *clean = [NSMutableDictionary new];
        for (NSString *field in @[@"key", @"title", @"start", @"end"])
            if ([day[field] isKindOfClass:NSString.class] && [day[field] length]) clean[field] = day[field];
        if (clean.count == 4 && list.count < 2000) [list addObject:clean];
    }
    return list;
}

+ (NSDictionary<NSString *, NSArray *> *)from:(NSArray<NSDictionary *> *)there to:(NSArray<NSDictionary *> *)wanted {
    NSMutableDictionary *left = [NSMutableDictionary new];
    NSMutableArray *add = [NSMutableArray new], *change = [NSMutableArray new], *remove = [NSMutableArray new];
    for (NSDictionary *day in there) {
        if (left[day[@"key"]]) [remove addObject:day]; // the same day twice
        else left[day[@"key"]] = day;
    }
    for (NSDictionary *day in wanted) {
        NSDictionary *old = left[day[@"key"]];
        if (!old) [add addObject:day];
        else if (![old isEqual:day]) [change addObject:day];
        [left removeObjectForKey:day[@"key"]];
    }
    [remove addObjectsFromArray:left.allValues];
    return @{@"add": add, @"change": change, @"remove": remove};
}

- (void)show:(NSArray<NSDictionary *> *)days then:(void (^)(NSString *))then {
    void (^answered)(BOOL, NSError *) = ^(BOOL granted, NSError *error) {
        dispatch_async(dispatch_get_main_queue(), ^{ then(granted ? ([self write:days] ? @"ok" : @"failed") : @"denied"); });
    };
    if (@available(macOS 14.0, *)) [self.store requestFullAccessToEventsWithCompletion:answered];
    else [self.store requestAccessToEntityType:EKEntityTypeEvent completion:answered];
}

- (BOOL)ours:(EKEvent *)event { return [event.URL.absoluteString hasPrefix:Mark]; }

- (NSArray<EKEvent *> *)eventsIn:(EKCalendar *)calendar {
    // A search reaches four years at most, which is more than the plan sends.
    NSDate *from = [NSDate dateWithTimeIntervalSinceNow:-700 * 86400.0], *to = [NSDate dateWithTimeIntervalSinceNow:730 * 86400.0];
    return [self.store eventsMatchingPredicate:[self.store predicateForEventsWithStartDate:from endDate:to calendars:@[calendar]]];
}

// The calendar that was made here. It gets another identifier when an account is synced anew, and is then known by its contents.
- (EKCalendar *)find {
    NSString *kept = [NSUserDefaults.standardUserDefaults stringForKey:Kept];
    EKCalendar *calendar = kept ? [self.store calendarWithIdentifier:kept] : nil;
    if (calendar || !kept) return calendar;
    for (EKCalendar *other in [self.store calendarsForEntityType:EKEntityTypeEvent]) {
        if (![other.title isEqual:Name] || !other.allowsContentModifications) continue;
        NSArray<EKEvent *> *events = [self eventsIn:other];
        BOOL all = events.count > 0;
        for (EKEvent *event in events) all = all && [self ours:event];
        if (all) return other;
    }
    return nil;
}

// iCloud comes first, since it reaches the phone. Some accounts do not let an app make calendars, so the next one is tried.
- (EKCalendar *)make {
    NSMutableArray<EKSource *> *places = [NSMutableArray new];
    for (EKSource *source in self.store.sources)
        if (source.sourceType == EKSourceTypeCalDAV && [source.title.lowercaseString containsString:@"icloud"]) [places addObject:source];
    EKSource *usual = self.store.defaultCalendarForNewEvents.source;
    if (usual) [places addObject:usual];
    for (EKSource *source in self.store.sources) if (source.sourceType == EKSourceTypeLocal) [places addObject:source];
    for (NSString *place in [places valueForKey:@"sourceIdentifier"]) {
        EKSource *source = [self.store sourceWithIdentifier:place]; // read again, since a failed attempt is thrown away below
        if (!source) continue;
        EKCalendar *calendar = [EKCalendar calendarForEntityType:EKEntityTypeEvent eventStore:self.store];
        calendar.title = Name;
        calendar.source = source;
        calendar.color = [NSColor colorWithRed:.27 green:.41 blue:.53 alpha:1];
        if ([self.store saveCalendar:calendar commit:YES error:nil]) return calendar;
        [self.store reset];
    }
    return nil;
}

- (BOOL)write:(NSArray<NSDictionary *> *)wanted {
    [self.store reset]; // what was read before the person allowed it, or before a change somewhere else, does not hold
    EKCalendar *calendar = [self find];
    if (!calendar && !wanted.count) return YES;
    if (!calendar) calendar = [self make];
    if (!calendar) return NO;
    [NSUserDefaults.standardUserDefaults setObject:calendar.calendarIdentifier forKey:Kept];

    NSMutableArray *there = [NSMutableArray new];
    NSMutableDictionary<NSString *, NSMutableArray<EKEvent *> *> *known = [NSMutableDictionary new];
    BOOL others = NO;
    for (EKEvent *event in [self eventsIn:calendar]) {
        // What the person has written in the calendar is left alone.
        if (![self ours:event]) { others = YES; continue; }
        NSString *key = [event.URL.absoluteString substringFromIndex:Mark.length];
        // An event that lasts all day ends in the last second of its last day.
        [there addObject:@{@"key": key, @"title": event.title ?: @"", @"start": [self.days stringFromDate:event.startDate], @"end": [self.days stringFromDate:event.endDate]}];
        if (!known[key]) known[key] = [NSMutableArray new];
        [known[key] addObject:event];
    }
    NSDictionary *steps = [CalendarSync from:there to:wanted];
    BOOL ok = YES;
    for (NSDictionary *day in steps[@"remove"]) {
        EKEvent *event = known[day[@"key"]].lastObject;
        [known[day[@"key"]] removeLastObject];
        ok = [self.store removeEvent:event span:EKSpanThisEvent commit:NO error:nil] && ok;
    }
    for (NSDictionary *day in [steps[@"add"] arrayByAddingObjectsFromArray:steps[@"change"]]) {
        EKEvent *event = known[day[@"key"]].firstObject ?: [EKEvent eventWithEventStore:self.store];
        event.calendar = calendar;
        event.title = day[@"title"];
        event.allDay = YES;
        event.startDate = [self.days dateFromString:day[@"start"]];
        event.endDate = [self.days dateFromString:day[@"end"]];
        event.availability = EKEventAvailabilityFree;
        event.URL = [NSURL URLWithString:[Mark stringByAppendingString:[day[@"key"] stringByAddingPercentEncodingWithAllowedCharacters:NSCharacterSet.URLPathAllowedCharacterSet]]];
        if (!event.startDate || !event.endDate) continue;
        ok = [self.store saveEvent:event span:EKSpanThisEvent commit:NO error:nil] && ok;
    }
    ok = [self.store commit:nil] && ok;
    // With nothing left to show the calendar goes too, unless the person has put something of their own in it.
    if (ok && !wanted.count && !others) {
        ok = [self.store removeCalendar:calendar commit:YES error:nil];
        if (ok) [NSUserDefaults.standardUserDefaults removeObjectForKey:Kept];
    }
    return ok;
}
@end
