# The demo run by hand, as the README runs it (bin/rails db:prepare, bin/rails server): Rails refuses to start an
# environment with no file of its own. config/application.rb holds what the demo needs everywhere; here, a change to a
# view or a controller shows on the next request without restarting the server.
Rails.application.configure do
	config.enable_reloading = true
	config.consider_all_requests_local = true
end
