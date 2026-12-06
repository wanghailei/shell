# The demo's one page: the frame, with the stores in main, as rows or pictures, and one of them in side, the first unless the
# page names another, each of its fields edited inline.
class PagesController < ApplicationController
	VIEWS = [ "rows", "pictures" ].freeze

	def show
		@stores = Store.order( :name )
		@store = params[ :store ] ? Store.find( params[ :store ] ) : @stores.first!
		@view = chosen_view
	end

	# The view switch, a stream only (view.turbo_stream.erb): it redraws main's list and the switch, so side keeps the store it
	# shows and its history. The page itself answers no stream, so a form's redirect to it still opens the whole page.
	def view
		@stores = Store.order( :name )
		@view = chosen_view
	end

private

	def chosen_view
		VIEWS.include?( params[ :view ] ) ? params[ :view ] : VIEWS.first
	end
end
