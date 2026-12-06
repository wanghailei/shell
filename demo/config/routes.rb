Rails.application.routes.draw do
	root "pages#show"
	get "view", to: "pages#view", as: :view
	resources :stores, only: [ :show, :create, :update ] do
		get :details, on: :member
	end
end
