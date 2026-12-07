import "@hotwired/turbo-rails"
// Carbon's side-nav menu and its items, for the menu's submenu; Shell draws them but an app loads them (vendor/javascript/carbon).
import "carbon/side-nav-menu"
import { Application } from "@hotwired/stimulus"
import { eagerLoadControllersFrom } from "@hotwired/stimulus-loading"

// Shell's controllers register under their own names, "shell" for shell/controllers/shell_controller and so on; the shell
// controller on #shell connects the frame.
const application = Application.start()
eagerLoadControllersFrom( "shell/controllers", application )
