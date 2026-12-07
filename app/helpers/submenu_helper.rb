# A menu that holds a menu, in the menu column: Carbon's UI Shell side-nav menu, cds-side-nav-menu, one level deep, its links
# Carbon's cds-side-nav-menu-item, which the app loads (README). Carbon expands and collapses it; shell.css draws it as the
# menu's rows. The current link, and the menu that holds it, are Carbon's active, and a menu that holds the current link
# opens expanded (Booklet's stops and Nexus's menu, approved by Hailei, 11 November 2026).
#
#   <%= submenu "Stores", [ [ "Rows", root_path( view: "rows" ) ], [ "Pictures", root_path( view: "pictures" ) ] ] %>
module SubmenuHelper
	# title: the menu's own row; links: each a label and its path; current: the path of the page shown, the request's own by
	# default, which marks the link to it.
	def submenu( title, links, current: request.fullpath )
		holding = links.any? do |_label, path|
			path == current
		end

		render "shell/submenu", title: title, links: links, current: current, holding: holding
	end
end
