require "test_helper"

# Shell 0.10.0: a menu that holds a menu, as Booklet's stops and Nexus's menu have one, drawn with Carbon's UI Shell side-nav
# menu, which the app loads.
class SubmenuHelperTest < ActionView::TestCase
	tests SubmenuHelper

	test "When a submenu is drawn, it is Carbon's side-nav menu, with an item for each link, and the current one active" do
		html = submenu "Stores", [ [ "Rows", "/?view=rows" ], [ "Pictures", "/?view=pictures" ] ], current: "/?view=pictures"

		assert_match %r{<cds-side-nav-menu title="Stores" data-controller="submenu" expanded active>}, html
		assert_includes html, %(<cds-side-nav-menu-item href="/?view=rows" data-submenu-target="item">Rows</cds-side-nav-menu-item>)
		assert_includes html, %(<cds-side-nav-menu-item href="/?view=pictures" data-submenu-target="item" active aria-current="page">Pictures</cds-side-nav-menu-item>)
	end

	test "When a submenu holds no current item, it is closed, and nothing in it is active" do
		html = submenu "Stores", [ [ "Rows", "/?view=rows" ] ], current: "/elsewhere"

		assert_includes html, %(<cds-side-nav-menu title="Stores" data-controller="submenu">)
		assert_not_includes html, "active"
	end

	test "When a submenu's words hold markup, they are drawn as words" do
		html = submenu "<b>Stores</b>", [ [ "<i>Rows</i>", "/" ] ], current: "/"

		assert_includes html, %(title="&lt;b&gt;Stores&lt;/b&gt;")
		assert_includes html, "&lt;i&gt;Rows&lt;/i&gt;"
	end
end
