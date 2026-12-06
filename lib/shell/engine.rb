require "rails/engine"
require "propshaft"
require "importmap-rails"

module Shell
	# The engine is all an app needs to take Shell in: Propshaft serves its app/assets as it serves any engine's, and these two
	# initialisers serve its app/javascript and add its pins to the app's importmap. An app's layout then links "shell" and
	# imports "shell" as it would its own files.
	class Engine < ::Rails::Engine
		initializer "shell.assets" do |application|
			application.config.assets.paths << root.join( "app/javascript" )
		end

		initializer "shell.importmap", before: "importmap" do |application|
			application.config.importmap.paths << root.join( "config/importmap.rb" )
			application.config.importmap.cache_sweepers << root.join( "app/javascript" )
		end

		# Every model may then name what is edited inline (editable_attributes), with nothing to include.
		initializer "shell.editable_attributes" do
			ActiveSupport.on_load( :active_record ) do
				include Shell::EditableAttributes
			end
		end
	end
end
