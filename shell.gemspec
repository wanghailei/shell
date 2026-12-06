require_relative "lib/shell/version"

# Shell as a gem, for a Rails app: bundling it brings Shell's stylesheets, its JavaScript and their importmap pins into the app,
# so nothing is copied. Production servers that reach no foreign service vendor the gem with the app (bundle cache), and fetch
# nothing from GitHub when they build or deploy.
Gem::Specification.new do |specification|
	specification.name = "shell"
	specification.version = Shell::VERSION
	specification.summary = "An application's frame for Rails: four columns, Carbon's look, and the Stimulus controllers and helpers that go with it."
	specification.authors = [ "WHL" ]
	specification.license = "MIT"
	specification.homepage = "https://github.com/wanghailei/shell"
	specification.required_ruby_version = ">= 3.4"
	specification.files = Dir[ "{app,config,lib}/**/*", "LICENSE", "README.md" ]

	# Rails serves the files and draws the pins; Propshaft and importmap-rails are the asset pipeline and the import maps every
	# app on Shell already uses. Nothing else: no Node, no build step, no CDN.
	specification.add_dependency "railties", ">= 8.1"
	specification.add_dependency "propshaft"
	specification.add_dependency "importmap-rails"
end
