import { redis } from "../lib/redis.js";
import cloudinary from "../lib/cloudinary.js";
import Product from "../models/product.model.js"
export const getAllProducts = async (req, res) => {
    try {
        const products = await Product.find({}); // get all products
        res.json({products});
    } catch (error) {
        console.log("Error in getAllProducts controller:" , error.message);
        res.status(500).json({ message:"Server Error", error: error.message });
    }
};

export const getFeaturedProducts = async (req,res) =>{
    try { // lets check if we have redis cache for featured products
       let featuredProducts = await redis.get("featured_products")
       if(featuredProducts){ 
        return res.json(JSON.parse(featuredProducts));
       }
       // if not in redis fetch from mongodb
       featuredProducts = await Product.find({ isFeatured: true }).lean(); // return js objects for performance
       if(!featuredProducts){
        return res.status(404).json({ message: "No featured products found" });
       }
       // store in redis quick access
       await redis.set("featured_products", JSON.stringify(featuredProducts)); 
        res.json(featuredProducts);
    } catch (error) {
        console.log("Error in getFeaturedProducts controller:" , error.message);
            res.status(500).json({ message:"Server Error", error: error.message });
        
    }
    
    
};

export const createProduct = async (req,res) => {
    try {
        const {name , description , price , image , category } = req.body;
        let cloudinaryResponse = null
        if(image){
         cloudinaryResponse =   await cloudinary.uploader.upload(image , { folder: "products"})
        }
        const product = await Product.create({
            name,
            description,
            price,
            image: cloudinaryResponse?.secure_url? cloudinaryResponse.secure_url : "",
            category,
        });
        res.status(201).json(product);
    } catch (error) {
        console.log("Error in createProduct controller:" , error.message);
        res.status(500).json({ message:"Server Error", error: error.message });
        
    }
};
// will delete from db and from cloudinary for images too
export const deleteProduct = async (req,res) => {
    try {
        const product = await Product.findById(req.params.id);
        if(!product){
            return res.status(404).json({ message: "Product not found" });
        }
        if(product.image){
            const publicId = product.image.split("/").pop().split(".")[0]; 
            try {
                await cloudinary.uploader.destroy(`products/${publicId}`);
                console.log("Deleted image from cloudinary");
            } catch (error) {
                console.log("error deleting image from cloudinary" , error);
            }
        }
        await Product.findByIdAndDelete(req.params.id);
        res.json({ message: "Product deleted successfully" });
        
    } catch (error) {
        console.log("Error in deleteProduct controller:" , error.message);
        res.status(500).json({ message:"Server Error", error: error.message });
        
    }

};
export const getRecommendedProducts = async (req,res) => {
    try {
        const products = await Product.aggregate([
            {
                $sample: { size: 3 } ,
            },
            {
                $project:{
                    _id:1,
                    name:1,
                    description:1,
                    image:1,
                    price:1,

                },
            },
        ]);
        res.json(products);
        
    } catch (error) {
        console.log("Error in getRecommendedProducts controller:" , error.message);
        res.status(500).json({ message:"Server Error", error: error.message });
        
    }
};
export const getProductsByCategory = async (req,res) => {
    const {category} = req.params;
    try {
        // allow case-insensitive matches and tolerate common separators like hyphens or spaces
        // e.g. category param 't-shirts' should match 'T-Shirts', 'tshirts', 'T shirts', etc.
        const safePattern = category.replace(/[-\s_]+/g, '[-\\s_]?');
        const regex = new RegExp(`^${safePattern}$`, 'i');
        const products = await Product.find({ category: regex });
        // return object shape consistent with other endpoints
        res.json({ products });
    } catch (error) {
        console.log("Error in getProductsByCategory controller:" , error.message);
        res.status(500).json({ message:"Server Error", error: error.message });
        
    }
};
// communicate with redis to update cache for toggle featured product
export const toggleFeaturedProduct = async (req,res) => {
    try {
        const product = await Product.findById(req.params.id);
        if(product){
            product.isFeatured = !product.isFeatured;
            const updatedProduct = await product.save();
            // update cache in redis
            await updateFeaturedProductsCache();
            res.json(updatedProduct);
        }else{
            res.status(404).json({ message: "Product not found" });
        }
        
    } catch (error) {
        console.log("Error in toggleFeaturedProduct controller:" , error.message);
        res.status(500).json({ message:"Server Error", error: error.message });
        
    }

};

async function updateFeaturedProductsCache(){
    try {

    // lean better for performance as we just need to read data and send to redis without mongoose document methods
        const featuredProducts = await Product.find({ isFeatured: true }).lean();
        await redis.set("featured_products", JSON.stringify(featuredProducts));
    } catch (error) {
        console.log("error in update cache function");
        
    }
}