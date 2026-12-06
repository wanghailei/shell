Store.find_or_create_by!( name: "Hangzhou Store" ) { it.assign_attributes( notes: "Opens at nine.", region: "East", staff: 12 ) }
Store.find_or_create_by!( name: "Xian Store" ) { it.assign_attributes( region: "West", staff: 8 ) }
