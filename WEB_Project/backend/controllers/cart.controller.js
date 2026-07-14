import Product from "../models/product.model.js";

const getItemProductId = (cartItem) => {
    if (!cartItem) return null;
    if (typeof cartItem === "string") return cartItem;
    if (cartItem.product) return cartItem.product.toString();
    return cartItem.id || cartItem._id || null;
};

export const getCartProducts = async (req, res) => {
	try {
		const productIds = req.user.cartItems.map(getItemProductId).filter(Boolean);
		const products = await Product.find({ _id: { $in: productIds } });
		// add quantity to each product
		const cartItems = products.map((product) => {
			const item = req.user.cartItems.find((cartItem) => {
				const cartItemId = getItemProductId(cartItem);
				return cartItemId === product._id.toString();
			});
			return {
				...product.toJSON(),
				quantity: item?.quantity || 1,
			};
		});
		res.json(cartItems);
	} catch (error) {
		console.log("Error in getCartProducts controller: " , error.message);
		res.status(500).json({message: "Server error" , error: error.message});
	}
};

export const addToCart = async (req,res) => {
	try {
		const { productId } = req.body;
		const user = req.user; // from protected route 
		const existingItem = user.cartItems.find((item) => getItemProductId(item) === productId);
		if (existingItem) {
			existingItem.quantity += 1;
		} else {
			user.cartItems.push({ product: productId, quantity: 1 });
		}
		await user.save();
		res.json(user.cartItems);
	} catch (error) {
		console.log("Error in addToCart controller: " , error.message); 
		res.status(500).json({message: "Server error" , error: error.message});
	}
};

export const removeAllFromCart = async (req, res) => {
	try {
		const { productId } = req.body;
		const user = req.user;
		if (!productId) {
			user.cartItems = [];
		} else {
			user.cartItems = user.cartItems.filter((item) => getItemProductId(item) !== productId);
		}
		await user.save();
		res.json(user.cartItems);
	} catch (error) {
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const updateQuantity = async (req, res) => {
	try {
		const { id: productId } = req.params; 
		const { quantity } = req.body;
		const user = req.user;
		const existingItem = user.cartItems.find((item) => getItemProductId(item) === productId);
		if (existingItem) {
			if (quantity === 0) {
				user.cartItems = user.cartItems.filter((item) => getItemProductId(item) !== productId);
				await user.save();
				return res.json(user.cartItems);
			}
			existingItem.quantity = quantity;
			await user.save();
			return res.json(user.cartItems);
		}
		res.status(404).json({message: "Product not found "});
	} catch (error) {
		console.log("Error in updateQuantity controller: " , error.message);
		res.status(500).json({message: "Server error" , error: error.message});
	}
};
