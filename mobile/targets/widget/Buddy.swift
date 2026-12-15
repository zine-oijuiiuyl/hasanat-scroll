import SwiftUI
import WidgetKit

struct BuddyEntry: TimelineEntry {
  let date: Date
  let snap: Snapshot
  var shown: Shown { Shown(snap: snap, date: date) }
}

// One picture now, then a new one whenever something changes by itself: the buddy's mood, midnight,
// and each prayer time. The app asks for a fresh timeline whenever its numbers change.
struct BuddyProvider: TimelineProvider {
  func placeholder(in context: Context) -> BuddyEntry { BuddyEntry(date: Date(), snap: .sample) }

  func getSnapshot(in context: Context, completion: @escaping (BuddyEntry) -> Void) {
    completion(BuddyEntry(date: Date(), snap: context.isPreview ? .sample : (Snapshot.load() ?? .sample)))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<BuddyEntry>) -> Void) {
    let now = Date()
    guard let snap = Snapshot.load() else {
      completion(Timeline(entries: [BuddyEntry(date: now, snap: .sample)], policy: .after(now.addingTimeInterval(3600))))
      return
    }
    let end = now.addingTimeInterval(48 * 3600)
    var times: [Date] = [now]
    let seen = Date(timeIntervalSince1970: snap.lastSeen / 1000)
    for h in [16.0, 40.0, 72.0] { times.append(seen.addingTimeInterval(h * 3600)) }
    let midnight = Calendar.current.startOfDay(for: now)
    for d in 1...2 { if let m = Calendar.current.date(byAdding: .day, value: d, to: midnight) { times.append(m) } }
    for p in snap.prayers { times.append(Date(timeIntervalSince1970: p.t / 1000 + 1)) }
    let entries = Array(Set(times.filter { $0 >= now && $0 <= end }.map { $0.timeIntervalSince1970 }))
      .sorted()
      .map { BuddyEntry(date: Date(timeIntervalSince1970: $0), snap: snap) }
    completion(Timeline(entries: entries, policy: .after(end)))
  }
}

// ---------- Look ----------
let gold = Color(red: 0.96, green: 0.72, blue: 0.24)
let cream = Color(red: 1.0, green: 0.97, blue: 0.9)
let faint = Color.white.opacity(0.6)

struct WidgetBG: View {
  var body: some View {
    ZStack {
      LinearGradient(colors: [Color(red: 0.05, green: 0.2, blue: 0.18), Color(red: 0.02, green: 0.1, blue: 0.09)], startPoint: .top, endPoint: .bottom)
      RadialGradient(colors: [gold.opacity(0.22), .clear], center: .init(x: 0.5, y: 0.35), startRadius: 0, endRadius: 90)
    }
  }
}

struct LevelBar: View {
  let p: Double
  var body: some View {
    GeometryReader { g in
      ZStack(alignment: .leading) {
        Capsule().fill(Color.white.opacity(0.15))
        Capsule().fill(gold).frame(width: max(6, g.size.width * p))
      }
    }
    .frame(height: 6)
  }
}

struct NextPrayer: View {
  let s: Shown
  var body: some View {
    if let p = s.next {
      HStack(spacing: 4) {
        Text("🕌").font(.system(size: 11))
        Text(p.n).font(.system(size: 12, weight: .semibold)).foregroundStyle(cream)
        Text(Date(timeIntervalSince1970: p.t / 1000), style: .time).font(.system(size: 12, weight: .bold)).foregroundStyle(gold)
      }
      .lineLimit(1)
      .minimumScaleFactor(0.7)
    }
  }
}

struct SmallView: View {
  let s: Shown
  var body: some View {
    VStack(spacing: 2) {
      if s.snap.hasBuddy || !s.snap.calm {
        ZStack(alignment: .topTrailing) {
          Image(s.buddyImage).resizable().scaledToFit()
          if s.snap.hasBuddy && s.mood != "happy" {
            Text(s.mood == "miss" ? "🥺" : s.mood == "sad" ? "😢" : "😭").font(.system(size: 18))
          }
        }
        .frame(maxHeight: .infinity)
        HStack(spacing: 6) {
          Text("📿 \(s.today)").font(.system(size: 15, weight: .heavy)).foregroundStyle(cream)
          if s.streak > 0 { Text("🔥\(s.streak)").font(.system(size: 13, weight: .bold)).foregroundStyle(gold) }
        }
        .lineLimit(1).minimumScaleFactor(0.6)
        HStack(spacing: 5) {
          Text(s.level).font(.system(size: 10, weight: .bold)).foregroundStyle(faint).fixedSize()
          LevelBar(p: s.snap.levelP)
        }
      } else {
        // Calm mode has no buddy and no levels: today's count and the next prayer.
        Spacer(minLength: 0)
        Text("📿").font(.system(size: 30))
        Text("\(s.today)").font(.system(size: 34, weight: .heavy)).foregroundStyle(cream).minimumScaleFactor(0.5)
        Text(s.snap.s.today).font(.system(size: 12, weight: .semibold)).foregroundStyle(faint)
        Spacer(minLength: 0)
        NextPrayer(s: s)
      }
    }
  }
}

struct MediumView: View {
  let s: Shown
  var body: some View {
    HStack(spacing: 10) {
      if !s.snap.calm {
        Image(s.buddyImage).resizable().scaledToFit().frame(maxWidth: 130)
      }
      VStack(alignment: s.snap.calm ? .center : .leading, spacing: 5) {
        if !s.snap.calm {
          Text(s.line).font(.system(size: 13, weight: .semibold)).foregroundStyle(gold).lineLimit(2).minimumScaleFactor(0.7)
        }
        HStack(alignment: .firstTextBaseline, spacing: 6) {
          Text("📿 \(s.today)").font(.system(size: 26, weight: .heavy)).foregroundStyle(cream)
          Text(s.snap.s.today).font(.system(size: 12, weight: .semibold)).foregroundStyle(faint)
        }
        .lineLimit(1).minimumScaleFactor(0.6)
        if !s.snap.calm {
          HStack(spacing: 6) {
            Text(s.level).font(.system(size: 11, weight: .bold)).foregroundStyle(faint).fixedSize()
            LevelBar(p: s.snap.levelP)
          }
        }
        if s.streak > 0 {
          Text("🔥 \(s.streak) · \(s.snap.s.streak)").font(.system(size: 12, weight: .semibold)).foregroundStyle(cream).lineLimit(1).minimumScaleFactor(0.7)
        }
        NextPrayer(s: s)
      }
      .frame(maxWidth: .infinity, alignment: s.snap.calm ? .center : .leading)
    }
  }
}

struct BuddyWidgetView: View {
  @Environment(\.widgetFamily) var family
  let entry: BuddyEntry
  var body: some View {
    Group {
      if family == .systemSmall { SmallView(s: entry.shown) } else { MediumView(s: entry.shown) }
    }
    .environment(\.layoutDirection, entry.snap.rtl ? .rightToLeft : .leftToRight)
    .containerBackground(for: .widget) { WidgetBG() }
  }
}

struct BuddyWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "BuddyWidget", provider: BuddyProvider()) { BuddyWidgetView(entry: $0) }
      .configurationDisplayName("Your buddy")
      .description("Your buddy, today's dhikr, your level and the next prayer.")
      .supportedFamilies([.systemSmall, .systemMedium])
  }
}

// ---------- Lock Screen ----------
struct LockView: View {
  @Environment(\.widgetFamily) var family
  let entry: BuddyEntry
  var body: some View {
    let s = entry.shown
    Group {
      switch family {
      case .accessoryCircular:
        if s.snap.calm {
          ZStack { AccessoryWidgetBackground(); VStack(spacing: 0) { Text("📿").font(.system(size: 12)); Text("\(s.today)").font(.system(size: 16, weight: .heavy)).minimumScaleFactor(0.5) } }
        } else {
          Gauge(value: s.snap.levelP) { Text("📿") } currentValueLabel: { Text("\(s.today)").minimumScaleFactor(0.5) }
            .gaugeStyle(.accessoryCircularCapacity)
        }
      case .accessoryRectangular:
        VStack(alignment: .leading, spacing: 1) {
          HStack(spacing: 4) {
            Text("📿 \(s.today)").font(.system(size: 15, weight: .heavy))
            Text(s.snap.s.today).font(.system(size: 12))
            if s.streak > 0 { Text("· 🔥\(s.streak)").font(.system(size: 12, weight: .semibold)) }
          }
          if s.snap.hasBuddy && s.mood != "happy" {
            Text(s.line).font(.system(size: 12)).lineLimit(1)
          } else if let p = s.next {
            HStack(spacing: 3) { Text("🕌 \(p.n)"); Text(Date(timeIntervalSince1970: p.t / 1000), style: .time) }.font(.system(size: 12)).lineLimit(1)
          } else if !s.snap.calm {
            Text(s.level).font(.system(size: 12))
          }
        }
        .minimumScaleFactor(0.7)
        .frame(maxWidth: .infinity, alignment: .leading)
      default:
        Text(s.streak > 0 ? "📿 \(s.today) · 🔥 \(s.streak)" : "📿 \(s.today) \(s.snap.s.today)")
      }
    }
    .environment(\.layoutDirection, entry.snap.rtl ? .rightToLeft : .leftToRight)
    .containerBackground(for: .widget) { Color.clear }
  }
}

struct BuddyLockWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "BuddyLockWidget", provider: BuddyProvider()) { LockView(entry: $0) }
      .configurationDisplayName("Today's dhikr")
      .description("Today's count, your streak and the next prayer on the Lock Screen.")
      .supportedFamilies([.accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}
