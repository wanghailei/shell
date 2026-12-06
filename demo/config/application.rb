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
		config.secret_key_base = "demo"   # the demo keeps no secrets and signs nothing that matters
		config.hosts.clear
		config.logger = ActiveSupport::Logger.new( $stdout ) if Rails.env.development?
	end
end
