import SwiftUI
import WidgetKit

// The iPhone widgets of Hasanat Scroll (Zine, 2026-12-15): the buddy on the Home Screen, and small
// counters on the Lock Screen. Their data comes from the app (src/widget.js) through the App Group.
@main
struct HasanatWidgets: WidgetBundle {
  var body: some Widget {
    BuddyWidget()
    BuddyLockWidget()
  }
}
