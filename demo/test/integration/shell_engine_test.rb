require "test_helper"

# Shell 0.4.0: an app takes Shell in by bundling it, with nothing copied.
class ShellEngineTest < ActionDispatch::IntegrationTest
	test "When an app bundles Shell, its page links shell.css and Rails serves it" do
		get root_path

		stylesheet = css_select( "link[rel=stylesheet]" ).map { it[ "href" ] }.find { it.match?( %r{/assets/shell-\h+\.css} ) }
		assert stylesheet, "The page links no shell.css."
		get stylesheet
		assert_response :success
		assert_includes response.body, "Shell #{ Shell::VERSION } "
	end

	test "When an app bundles Shell, its importmap pins shell and Rails serves it" do
		get root_path

		imports = JSON.parse( css_select( "script[type=importmap]" ).first.text ).fetch( "imports" )
		assert imports[ "shell" ], "The importmap pins no shell."
		get imports[ "shell" ]
		assert_response :success
		assert_includes response.body, "Shell #{ Shell::VERSION } "
	end

	test "When an app bundles Shell, its importmap pins Shell's controllers under shell/controllers" do
		get root_path

		imports = JSON.parse( css_select( "script[type=importmap]" ).first.text ).fetch( "imports" )
		[ "shell", "column", "carbon", "editable" ].each do |name|
			pin = "shell/controllers/#{ name }_controller"
			assert imports[ pin ], "The importmap pins no #{ pin }."
			get imports[ pin ]
			assert_response :success
			assert_includes response.body, "export default class"
		end
	end
end
