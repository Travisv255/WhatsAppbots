insert into categories(name,slug) values('Burgers','burgers'),('Pizza','pizza'),('Chicken','chicken'),('Main Dishes','main'),('Drinks','drinks');
insert into products(category_id,name,slug,description,price,is_featured)
select c.id,v.n,v.s,v.d,v.p,v.f from (values
('burgers','Classic Beef Burger','beef-burger','Beef patty, cheese, lettuce and house sauce',12000,true),
('burgers','Chicken Burger','chicken-burger','Crispy chicken with slaw',11000,false),
('pizza','Margherita','margherita','Tomato, mozzarella and basil',18000,false),
('pizza','Chicken BBQ Pizza','bbq-pizza','Chicken, onion and barbecue sauce',24000,true),
('chicken','Grilled Half Chicken','grilled-chicken','Charcoal grilled with lemon and pili pili',16000,true),
('chicken','Crispy Wings','wings','Six wings with dipping sauce',10000,false),
('main','Beef Pilau','pilau','Spiced rice with beef and kachumbari',9000,true),
('main','Chips Mayai','chips-mayai','Fries omelette with salad',6000,false),
('drinks','Fresh Passion Juice','passion-juice','Freshly blended, served cold',4000,false),
('drinks','Soda','soda','500 ml bottle',1500,false)) v(c,n,s,d,p,f) join categories c on c.slug=v.c;



