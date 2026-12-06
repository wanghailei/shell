import "@hotwired/turbo-rails"
import { Application } from "@hotwired/stimulus"
import { eagerLoadControllersFrom } from "@hotwired/stimulus-loading"
import * as shell from "shell"

// Shell's controllers register under their own names: "editable" for shell/controllers/editable_controller.
const application = Application.start()
eagerLoadControllersFrom( "shell/controllers", application )

shell.connect( document.getElementById( "shell" ) )
