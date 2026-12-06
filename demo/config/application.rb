require_relative "boot"

require "rails"
require "active_model/railtie"
require "active_record/railtie"
require "action_controller/railtie"
require "action_view/railtie"
require "rails/test_unit/railtie"

Bundler.require( *Rails.groups )

# The demo: every Shell standard on one Rails app, to click through and to copy from. Its tests are Shell's Rails tests.
module Demo
	class Application < Rails::Application
		config.load_defaults 8.1
		config.eager_load = ENV[ "CI" ].present?

		# The demo runs only on a developer's machine or a test VM, where it keeps no secrets and answers any host name.
		# An app copying from it keeps its own credentials and hosts.
		if Rails.env.local?
			config.secret_key_base = "demo"
			config.hosts.clear
		end
		config.logger = ActiveSupport::Logger.new( $stdout ) if Rails.env.development?
	end
end
