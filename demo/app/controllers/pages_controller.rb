# The demo's one page: the frame, with the stores in main, as rows or pictures, and one of them in side, the first unless the
# page names another, each of its fields edited inline.
class PagesController < ApplicationController
	VIEWS = [ "rows", "pictures" ].freeze

	def show
		@stores = Store.order( :name )
		@store = params[ :store ] ? Store.find( params[ :store ] ) : @stores.first!
		@view = VIEWS.include?( params[ :view ] ) ? params[ :view ] : VIEWS.first
	end
end
