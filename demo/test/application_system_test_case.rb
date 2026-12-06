require "test_helper"

# The demo in Chrome, headless, at a 14-inch MacBook Pro's width. SHELL_CHROME names the browser where Google Chrome is not
# installed, such as a Linux VM's /usr/bin/chromium.
class ApplicationSystemTestCase < ActionDispatch::SystemTestCase
	driven_by :selenium, using: :headless_chrome, screen_size: [ 1512, 900 ] do |options|
		options.binary = ENV[ "SHELL_CHROME" ] if ENV[ "SHELL_CHROME" ]
		options.add_argument "--no-sandbox"
	end
end

# Why: between tests Capybara 3.40 asks Chrome to clear the data of the origin "*", which Chrome 158 refuses as no valid URL,
# and every test then ends in that error. Where Chrome refuses, the cookies are cleared instead, which is all the demo keeps.
module ChromeStorageReset
	def execute_cdp( command, **parameters )
		super
	rescue Selenium::WebDriver::Error::InvalidArgumentError
		raise unless command == "Storage.clearDataForOrigin"

		browser.manage.delete_all_cookies
	end
end
Capybara::Selenium::Driver::ChromeDriver.prepend ChromeStorageReset
