# The demo's tests, as a new Rails app's: a request carries no CSRF token, and an error raised while serving one reaches
# the test rather than an error page.
Rails.application.configure do
	config.action_controller.allow_forgery_protection = false
	config.action_dispatch.show_exceptions = :rescuable
end
