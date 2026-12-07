require "application_system_test_case"

# Shell 0.10.0: the demo's menu holds a submenu, Carbon's side-nav menu, drawn as the menu's rows: each row 40px high and the
# menu's full width, the current item with the accent's 3px bar, and Carbon's own expanding and collapsing.
class SubmenuTest < ApplicationSystemTestCase
	test "When the page opens in a view, the menu's submenu is open, with that view's item current" do
		visit root_path( view: "pictures" )

		assert_selector "#menu cds-side-nav-menu[title='Stores'][expanded][active]"
		assert_selector "#menu cds-side-nav-menu-item[active]", text: "Pictures"
		assert_no_selector "#menu cds-side-nav-menu-item[active]", text: "Rows"
	end

	# Shell 0.10.1: the demo's menu stays across visits (data-turbo-permanent), as an app's does, so Turbo keeps the menu drawn
	# for the first page; the submenu takes the new page's marking before each visit renders.
	test "When Turbo visits another view while the menu stays, the current item moves with it, and its submenu opens" do
		visit root_path( view: "pictures" )
		assert_selector "#menu cds-side-nav-menu-item[active]", text: "Pictures"
		execute_script( "document.querySelector( '#menu cds-side-nav-menu' ).shadowRoot.querySelector( \"[part~='expando']\" ).click()" )
		assert_no_selector "#menu cds-side-nav-menu[expanded]"

		execute_script( "document.querySelector( '#menu' ).dataset.stayed = 'yes'; Turbo.visit( '#{ root_path( view: "rows" ) }' )" )
		# the new page has rendered, so what follows is the menu Turbo kept, not the old page's before it went
		assert_selector "#main_view_switch a[title='Rows'][aria-pressed='true']"
		assert_selector "#menu[data-stayed='yes'] cds-side-nav-menu-item[active][aria-current='page']", text: "Rows"
		assert_no_selector "#menu cds-side-nav-menu-item[active]", text: "Pictures"
		assert_no_selector "#menu cds-side-nav-menu-item[aria-current]", text: "Pictures"
		assert_selector "#menu cds-side-nav-menu[title='Stores'][expanded][active]"
	end

	test "When the submenu is drawn, its rows span the menu, each 40px high, with their titles in line, and the current item and its menu have the accent's bar" do
		visit root_path( view: "pictures" )
		assert_selector "#menu cds-side-nav-menu-item[active]"

		look = evaluate_script( <<~JS )
			( () => {
				const menu = document.querySelector( "#menu cds-side-nav-menu" )
				const part = ( host, name ) => host.shadowRoot.querySelector( `[part~='${ name }']` )
				const current = part( document.querySelector( "#menu cds-side-nav-menu-item[active]" ), "link" )
				const row = part( menu, "expando" ).getBoundingClientRect()
				const item = current.getBoundingClientRect()
				const column = document.querySelector( "#menu" ).getBoundingClientRect()
				const accent = getComputedStyle( document.getElementById( "shell" ) ).getPropertyValue( "--shell-accent" )
				const probe = document.createElement( "span" )
				probe.style.color = accent
				document.body.append( probe )
				const titles = [ part( menu, "title" ), part( document.querySelector( "#menu cds-side-nav-menu-item" ), "title" ) ].map( title => title.getBoundingClientRect().left - column.left )
				return { defined: !!customElements.get( "cds-side-nav-menu" ), rowHeight: row.height, rowLeft: row.left, rowRight: row.right, titles: titles,
					menuLeft: column.left, menuRight: column.right, itemHeight: item.height, itemLeft: item.left, itemRight: item.right,
					titleBar: getComputedStyle( part( menu, "expando" ) ).borderLeftColor,
					bar: getComputedStyle( current ).borderLeftColor, barWidth: getComputedStyle( current ).borderLeftWidth, accent: getComputedStyle( probe ).color }
			} )()
		JS
		assert look[ "defined" ], "Carbon's side-nav menu is not loaded."
		assert_equal [ 40, 40 ], [ look[ "rowHeight" ], look[ "itemHeight" ] ]
		assert_equal look[ "menuLeft" ], look[ "rowLeft" ]
		assert_in_delta look[ "menuRight" ] - 1, look[ "rowRight" ], 0.5
		assert_equal [ look[ "rowLeft" ], look[ "rowRight" ] ], [ look[ "itemLeft" ], look[ "itemRight" ] ]
		# The current item and the menu that holds it both carry the accent's bar.
		assert_equal [ "3px", look[ "accent" ], look[ "accent" ] ], [ look[ "barWidth" ], look[ "bar" ], look[ "titleBar" ] ]
		# The menu's title starts one base space in, as the menu's other rows do; its items' one base space further, under it,
		# where Booklet's items' titles stand after their numbers (Shell 0.10.2).
		assert_equal [ 40, 80 ], look[ "titles" ]
	end

	# Shell 0.10.2: the menu stays across visits, so the row a mouse clicked keeps the focus; as Shell's icon buttons, it shows
	# no focus box for a mouse, and Carbon's for the keyboard. The look names the focused component and its focus box.
	FOCUS_BOX = <<~JS
		( () => {
			const host = document.activeElement
			const inner = host.shadowRoot && host.shadowRoot.activeElement
			if( !inner ) return host.localName
			const style = getComputedStyle( inner )
			const box = style.outlineStyle === "none" || style.outlineWidth === "0px" || style.outlineColor === "rgba(0, 0, 0, 0)" ? "none" : `${ style.outlineWidth } ${ style.outlineStyle }`
			return `${ host.localName } ${ inner.getAttribute( "part" ).split( " " )[ 0 ] }: ${ box }`
		} )()
	JS

	test "When a submenu item or the submenu's title is clicked, it shows no focus box, and when the keyboard reaches it, it does" do
		visit root_path( view: "pictures" )
		find( "#menu cds-side-nav-menu-item", text: "Rows" ).click
		assert_selector "#menu cds-side-nav-menu-item[active]", text: "Rows"
		# Carbon fades its focus box in over 110ms (transition: outline .11s), so each look waits past that
		sleep 0.3
		assert_equal "cds-side-nav-menu-item link: none", evaluate_script( FOCUS_BOX )

		find( "#menu cds-side-nav-menu" ).shadow_root.find( "[part~='expando']" ).click
		sleep 0.3
		assert_equal "cds-side-nav-menu expando: none", evaluate_script( FOCUS_BOX )

		visit root_path( view: "pictures" )
		looks = 12.times.map do
			page.driver.browser.action.send_keys( :tab ).perform
			sleep 0.3
			evaluate_script( FOCUS_BOX )
		end
		assert_includes looks, "cds-side-nav-menu expando: 2px solid"
		assert_includes looks, "cds-side-nav-menu-item link: 2px solid"
	end

	test "When the submenu's title is pressed, Carbon closes it, and opens it again" do
		visit root_path
		assert_selector "#menu cds-side-nav-menu[expanded]"

		execute_script( "document.querySelector( '#menu cds-side-nav-menu' ).shadowRoot.querySelector( \"[part~='expando']\" ).click()" )
		assert_no_selector "#menu cds-side-nav-menu[expanded]"

		execute_script( "document.querySelector( '#menu cds-side-nav-menu' ).shadowRoot.querySelector( \"[part~='expando']\" ).click()" )
		assert_selector "#menu cds-side-nav-menu[expanded]"
	end
end
