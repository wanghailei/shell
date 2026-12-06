require "application_system_test_case"

# Shell 0.7.0: the demo's frame, every Shell standard to click: the layouts the shell controller changes, side's and more's
# own back and forward, the view switch, the primary button, and edges to drag.
class FrameTest < ApplicationSystemTestCase
	setup do
		visit root_path
		assert_selector "#side .head .title", text: "Hangzhou Store"
	end

	test "When a store in main is clicked, side shows it, with its name in side's head" do
		click_link "Xian Store"

		assert_selector "#side .head .title", text: "Xian Store"
		assert_selector "#side ##{ dom_id( stores( :xian ), :name ) }"
	end

	test "When side goes back, it shows the store before, and forward the one after" do
		click_link "Xian Store"
		assert_selector "#side .head .title", text: "Xian Store"

		find( "#side button[title='Back']" ).click
		assert_selector "#side .head .title", text: "Hangzhou Store"
		find( "#side button[title='Forward']" ).click
		assert_selector "#side .head .title", text: "Xian Store"
	end

	test "When the menu button is pressed, the menu goes, and comes back when it is pressed again" do
		click_button "Show or hide the menu"
		assert_equal "show-main-side", layout

		click_button "Show or hide the menu"
		assert_equal "show-menu-main-side", layout
	end

	test "When side is closed, it goes, and main and the menu stay" do
		find( "#side button[title='Close side']" ).click

		assert_equal "show-menu-main", layout
	end

	test "When a store's details are opened, more shows them, and closing more leaves side open" do
		click_link "Details"
		assert_selector "#more .head .title", text: "Details"
		assert_equal "show-menu-main-side-more", layout

		find( "#more button[title='Close more']" ).click
		assert_equal "show-menu-main-side", layout
	end

	test "When the view switch is pressed, the stores show as pictures, and the pressed button says which" do
		assert_selector ".view-switch [title='Rows'][aria-pressed='true']"

		find( ".view-switch [title='Pictures']" ).click

		assert_selector ".demo-stores--pictures"
		assert_selector ".view-switch [title='Pictures'][aria-pressed='true']"
		assert_selector ".view-switch [title='Rows'][aria-pressed='false']"
	end

	test "When the view switch is pressed, side keeps the store it shows, and its history" do
		click_link "Xian Store"
		assert_selector "#side .head .title", text: "Xian Store"

		find( ".view-switch [title='Pictures']" ).click

		assert_selector ".demo-stores--pictures"
		assert_selector "#side .head .title", text: "Xian Store"
		find( "#side button[title='Back']" ).click
		assert_selector "#side .head .title", text: "Hangzhou Store"
	end

	test "When the primary button is pressed, a new store is made, listed in main, and opens in side" do
		assert_difference -> { Store.count }, 1 do
			click_button "New store"
			assert_selector "#side .head .title", text: "New store 3"
		end
		assert_selector "#main .demo-stores a", text: "New store 3"
	end

	test "When the page opens, the shell controller connects the frame, whose edges drag, and disconnects it when it goes" do
		assert_selector "#menu > .handle", visible: :all

		execute_script( "document.getElementById( 'shell' ).removeAttribute( 'data-controller' )" )
		assert_no_selector "#menu > .handle", visible: :all
	end

private

	def layout
		find( "#shell" )[ :class ].split.find { it.start_with?( "show-" ) }
	end
end
