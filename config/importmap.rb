# Shell's pins, drawn into the importmap of every app that bundles Shell: the frame's module, and Shell's Stimulus
# controllers, one per file, under "shell/controllers/", for an app to register.
pin "shell", to: "shell.js"
pin_all_from File.expand_path( "../app/javascript/shell/controllers", __dir__ ), under: "shell/controllers", to: "shell/controllers"
