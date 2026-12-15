import Foundation

// What the app last wrote for the widget (src/widget.js snapshot()). Everything that changes with time
// (the buddy's mood, a new day, the next prayer) is worked out here from the times in it.
struct Prayer: Codable { let n: String; let t: Double }

struct Words: Codable {
  var today = "Today", next = "Next", meet = "Open the app to meet your buddy", happy = "Let's remember Allah!"
  var lv = "Lv {n}", streak = "Day streak", miss = "I missed you! 🥺", sad = "Where have you been? 😢", upset = "I was so lonely... 😭"
}

struct Snapshot: Codable {
  var v = 1
  var mode = "game"
  var gender = ""
  var stage = 0
  var level = 1
  var levelP = 0.0
  var today = 0
  var day = ""
  var streak = 0
  var lastDay = 0.0
  var lastSeen = 0.0
  var rtl = false
  var prayers: [Prayer] = []
  var s = Words()

  static let group = "group.app.hasanatscroll.mobile"
  static let key = "hasanat.widget"

  static func load() -> Snapshot? {
    guard let json = UserDefaults(suiteName: group)?.string(forKey: key), let data = json.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(Snapshot.self, from: data)
  }

  // A picture for the widget gallery and for a phone where the app hasn't been opened since installing.
  static let sample: Snapshot = {
    var s = Snapshot()
    s.gender = "m"; s.stage = 3; s.level = 7; s.levelP = 0.6; s.today = 99; s.streak = 5
    s.day = dayKey(Date()); s.lastDay = Calendar.current.startOfDay(for: Date()).timeIntervalSince1970 * 1000
    s.lastSeen = Date().timeIntervalSince1970 * 1000
    let noon = Calendar.current.startOfDay(for: Date()).addingTimeInterval(15.6 * 3600)
    s.prayers = [Prayer(n: "Asr", t: noon.timeIntervalSince1970 * 1000)]
    return s
  }()

  static func dayKey(_ d: Date) -> String {
    let c = Calendar.current.dateComponents([.year, .month, .day], from: d)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
  }

  var calm: Bool { mode == "calm" }
  var hasBuddy: Bool { !calm && !gender.isEmpty }
}

// What one widget picture shows at one moment.
struct Shown {
  let snap: Snapshot
  let date: Date

  // The same moods as the app (game.js moodFor): the longer away, the sadder.
  var mood: String {
    let h = (date.timeIntervalSince1970 * 1000 - snap.lastSeen) / 3_600_000
    return h >= 72 ? "upset" : h >= 40 ? "sad" : h >= 16 ? "miss" : "happy"
  }
  var buddyImage: String {
    let g = snap.gender == "f" ? "f" : "m"
    return "buddy_\(g)_\(min(max(snap.stage, 0), 5))_\(snap.hasBuddy ? mood : "happy")"
  }
  var line: String {
    if !snap.calm && snap.gender.isEmpty { return snap.s.meet }
    switch mood { case "miss": return snap.s.miss; case "sad": return snap.s.sad; case "upset": return snap.s.upset; default: return snap.s.happy }
  }
  // Today's count goes back to 0 on a new day, even if the app wasn't opened.
  var today: Int { snap.day == Snapshot.dayKey(date) ? snap.today : 0 }
  var streak: Int {
    guard snap.streak > 0, snap.lastDay > 0 else { return 0 }
    let last = Calendar.current.startOfDay(for: Date(timeIntervalSince1970: snap.lastDay / 1000))
    let gap = Calendar.current.dateComponents([.day], from: last, to: Calendar.current.startOfDay(for: date)).day ?? 99
    return gap <= 1 ? snap.streak : 0
  }
  var level: String { snap.s.lv.replacingOccurrences(of: "{n}", with: "\(snap.level)") }
  var next: Prayer? { snap.prayers.first { $0.t / 1000 > date.timeIntervalSince1970 } }
}
