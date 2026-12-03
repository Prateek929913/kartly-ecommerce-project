const API="/api";
const products=[
{id:"p1",name:"Wireless Bluetooth Headphones",category:"Electronics",price:2499,mrp:4999,rating:4.4,image:"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80"},
{id:"p2",name:"AMOLED Smartwatch",category:"Electronics",price:3299,mrp:6999,rating:4.2,image:"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80"},
{id:"p3",name:"Fast Charging Power Bank",category:"Electronics",price:1399,mrp:2499,rating:4.3,image:"https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=700&q=80"},
{id:"p4",name:"RGB Gaming Keyboard",category:"Electronics",price:1899,mrp:3499,rating:4.1,image:"https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=700&q=80"},
{id:"p5",name:"Cotton T-Shirt",category:"Fashion",price:699,mrp:1799,rating:4,image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80"},
{id:"p6",name:"Running Shoes",category:"Fashion",price:1599,mrp:3299,rating:4.3,image:"https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80"},
{id:"p7",name:"Canvas Laptop Backpack",category:"Fashion",price:999,mrp:1999,rating:4.4,image:"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80"},
{id:"p8",name:"Insulated Water Bottle",category:"Home",price:549,mrp:999,rating:4.5,image:"https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80"},
{id:"p9",name:"Non-Stick Cookware",category:"Home",price:2199,mrp:4500,rating:4.2,image:"https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=700&q=80"},
{id:"p10",name:"Modern Desk Lamp",category:"Home",price:849,mrp:1599,rating:4.3,image:"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80"},
{id:"p11",name:"Python Programming Book",category:"Books",price:699,mrp:1299,rating:4.7,image:"https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=700&q=80"},
{id:"p12",name:"Atomic Habits Book",category:"Books",price:399,mrp:799,rating:4.6,image:"https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80"}];
let allProducts=[], cat="all", query="", sort="featured", cart=JSON.parse(localStorage.getItem("kartly-cart")||"{}");
let token=localStorage.getItem("kartly-token"), user=JSON.parse(localStorage.getItem("kartly-user")||"null");
const $=id=>document.getElementById(id), money=n=>"₹"+Number(n).toLocaleString("en-IN");
async function api(path,options={}){let headers={"Content-Type":"application/json",...(options.headers||{})};if(token)headers.Authorization="Bearer "+token;let r=await fetch(API+path,{...options,headers});let d=await r.json().catch(()=>({message:"Server response error"}));if(!r.ok)throw Error(d.message||"Request failed");return d}
function notify(s){$("toast").textContent=s;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
function saveCart(){localStorage.setItem("kartly-cart",JSON.stringify(cart));renderCart()}
function openPanel(id){$(id).hidden=false}
function closePanel(id){$(id).hidden=true}
document.addEventListener("click",e=>{if(e.target.dataset.close)closePanel(e.target.dataset.close)});
function render(){
let list=allProducts.filter(p=>(cat==="all"||p.category===cat)&&p.name.toLowerCase().includes(query.toLowerCase()));
if(sort==="low")list.sort((a,b)=>a.price-b.price);if(sort==="high")list.sort((a,b)=>b.price-a.price);if(sort==="rating")list.sort((a,b)=>(b.rating||0)-(a.rating||0));
$("resultInfo").textContent=list.length+" products";
$("productGrid").innerHTML=list.map(p=>`<article class="card"><img class="product-img" src="${safe(p.image)}" alt="${safe(p.name)}" loading="lazy" onerror="this.src='https://placehold.co/500x400?text=Product+Photo'"><h3>${safe(p.name)}</h3><div class="stars">★ ${(p.rating||4).toFixed(1)}</div><div class="price">${money(p.price)}</div><div class="mrp"><s>${money(p.mrp||p.price)}</s> <span class="off">${Math.max(0,Math.round((1-p.price/(p.mrp||p.price))*100))}% off</span></div><button class="btn" data-add="${p._id||p.id}">Add to cart</button></article>`).join("")||"<div class=empty>No products found.</div>";
let cats=["all",...new Set(allProducts.map(p=>p.category))];$("catSelect").innerHTML=cats.map(c=>`<option value="${c}">${c==="all"?"All":safe(c)}</option>`).join("");$("catSelect").value=cat;
$("subnav").innerHTML=cats.map(c=>`<button data-cat="${c}" class="${cat===c?"active":""}">${c==="all"?"All":safe(c)}</button>`).join("");
}
function safe(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderCart(){let entries=Object.entries(cart).map(([id,qty])=>({p:allProducts.find(p=>(p._id||p.id)==id),qty})).filter(x=>x.p);let total=entries.reduce((s,x)=>s+x.p.price*x.qty,0);$("cartCount").textContent=entries.reduce((s,x)=>s+x.qty,0);$("cartTotal").textContent=money(total);$("cartItems").innerHTML=entries.map(({p,qty})=>`<div class=line><img class=mini src="${safe(p.image)}"><div class=info>${safe(p.name)}<br><b>${money(p.price)}</b><br><button data-minus="${p._id||p.id}">−</button> ${qty} <button data-plus="${p._id||p.id}">+</button><button data-remove="${p._id||p.id}">Remove</button></div></div>`).join("")||"<p>Your cart is empty.</p>"}
function setUser(u,t){user=u;token=t;localStorage.setItem("kartly-user",JSON.stringify(u));localStorage.setItem("kartly-token",t);updateNav()}
function updateNav(){$("accountBtn").textContent=user?("Hi, "+user.name.split(" ")[0]):"Sign in";$("adminBtn").hidden=!user||user.role!=="admin";$("deliverTo").textContent=user?.address||"Add delivery address"}
$("accountBtn").onclick=()=>{openPanel("accountPanel");$("accountContent").innerHTML=user?`<p>Signed in as <b>${safe(user.email)}</b></p><form id=profileForm><input name=name value="${safe(user.name)}" required placeholder="Full name"><input name=address value="${safe(user.address||"")}" placeholder="Delivery address" required><button class=btn>Save account details</button></form><button id=logout>Sign out</button>`:`<div class=auth><h3>Create account / Sign in</h3><form id=authForm><input name=name placeholder="Full name (for registration)"><input name=email type=email required placeholder="Email"><input name=password type=password minlength=6 required placeholder="Password (min 6 characters)"><input name=address placeholder="Delivery address"><button class=btn name=mode value=register>Create account</button><button class=btn name=mode value=login>Sign in</button></form><small>Register or sign in with your email and password.</small></div>`};
$("accountContent").addEventListener("submit",async e=>{e.preventDefault();try{let f=new FormData(e.target);if(e.target.id==="authForm"){let mode=e.submitter.value;let d=await api("/auth/"+mode,{method:"POST",body:JSON.stringify(Object.fromEntries(f))});setUser(d.user,d.token);notify("Welcome!");$("accountBtn").click()}else{let d=await api("/auth/profile",{method:"PUT",body:JSON.stringify(Object.fromEntries(f))});setUser(d.user,token);notify("Account updated")}}catch(err){notify(err.message)}});
$("accountContent").addEventListener("click",e=>{if(e.target.id==="logout"){token=null;user=null;localStorage.removeItem("kartly-token");localStorage.removeItem("kartly-user");updateNav();closePanel("accountPanel");notify("Signed out")}});
$("ordersBtn").onclick=async()=>{openPanel("ordersPanel");$("ordersContent").innerHTML="Loading…";try{if(!user)throw Error("Please sign in to see your orders.");let d=await api("/orders");$("ordersContent").innerHTML=d.orders.map(o=>`<article class=order><b>Order ${o._id.slice(-7).toUpperCase()}</b> · ${new Date(o.createdAt).toLocaleString()} · <strong>${safe(o.status)}</strong><p>${o.items.map(i=>safe(i.name)+" × "+i.quantity).join(", ")}</p><b>Total ${money(o.total)}</b></article>`).join("")||"No orders yet."}catch(e){$("ordersContent").textContent=e.message}};
$("adminBtn").onclick=async()=>{openPanel("adminPanel");await loadAdmin()};
async function loadAdmin(){try{let d=await api("/admin/products");$("adminProducts").innerHTML=d.products.map(p=>`<div class=adminrow><img class=mini src="${safe(p.image)}"><span>${safe(p.name)} · ${money(p.price)}</span><button data-edit="${p._id}">Edit</button><button data-del="${p._id}">Delete</button></div>`).join("")}catch(e){notify(e.message)}}
$("productForm").onsubmit=async e=>{e.preventDefault();try{let f=Object.fromEntries(new FormData(e.target));f.price=+f.price;f.mrp=+f.mrp;await api("/admin/products",{method:"POST",body:JSON.stringify(f)});e.target.reset();await loadAdmin();await refresh();notify("Product added")}catch(e){notify(e.message)}};
$("adminProducts").onclick=async e=>{if(e.target.dataset.del)try{await api("/admin/products/"+e.target.dataset.del,{method:"DELETE"});await loadAdmin();await refresh();notify("Product deleted")}catch(x){notify(x.message)}
if(e.target.dataset.edit){let p=allProducts.find(x=>x._id===e.target.dataset.edit);if(!p)return;let name=prompt("Product name",p.name);if(name===null)return;let price=prompt("Price",p.price);if(price===null)return;let image=prompt("Image URL",p.image);if(image===null)return;try{await api("/admin/products/"+p._id,{method:"PUT",body:JSON.stringify({name,price:+price,image})});await loadAdmin();await refresh();notify("Product updated")}catch(x){notify(x.message)}}};
async function refresh(){try{allProducts=(await api("/products")).products}catch{allProducts=products}render();renderCart()}
$("productGrid").onclick=e=>{let id=e.target.dataset.add;if(id){cart[id]=(cart[id]||0)+1;saveCart();notify("Added to cart")}};
$("cartItems").onclick=e=>{let d=e.target.dataset,id=d.plus||d.minus||d.remove;if(!id)return;if(d.plus)cart[id]=(cart[id]||0)+1;else if(d.minus){cart[id]--;if(cart[id]<=0)delete cart[id]}else delete cart[id];saveCart()};
$("subnav").onclick=e=>{if(e.target.dataset.cat){cat=e.target.dataset.cat;render()}};
$("searchForm").onsubmit=e=>{e.preventDefault();query=$("searchInput").value.trim();cat=$("catSelect").value;render()};
$("sortSelect").onchange=e=>{sort=e.target.value;render()};
$("openCart").onclick=()=>{$("cartDrawer").classList.add("open");$("overlay").classList.add("show")};function closeCart(){$("cartDrawer").classList.remove("open");$("overlay").classList.remove("show")} $("closeCart").onclick=closeCart;$("overlay").onclick=closeCart;
$("checkoutBtn").onclick = async () => {

    // Read the latest login information from browser storage
    token = localStorage.getItem("kartly-token");

    try {
        user = JSON.parse(localStorage.getItem("kartly-user") || "null");
    } catch {
        user = null;
    }

    // Check whether the customer is logged in
    if (!user || !token) {
        closeCart();
        $("accountBtn").click();
        notify("Please sign in before checkout");
        return;
    }

    // Prepare cart items
    let items = Object.entries(cart).map(([productId, quantity]) => ({
        productId,
        quantity
    }));

    if (!items.length) {
        notify("Your cart is empty");
        return;
    }

    // Place order
    try {
        let d = await api("/orders", {
            method: "POST",
            body: JSON.stringify({ items })
        });

        cart = {};
        saveCart();
        closeCart();

        notify("Order placed successfully!");

        $("ordersBtn").click();

    } catch (e) {
        notify(e.message);
    }
};
updateNav();refresh();