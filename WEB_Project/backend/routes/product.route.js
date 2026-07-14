import express from 'express';
import { createProduct,deleteProduct, getAllProducts , getFeaturedProducts , getRecommendedProducts , getProductsByCategory , toggleFeaturedProduct} from '../controllers/product.controller.js';
import { adminRoute,protectRoute } from '../middleware/auth.middleware.js';
const router = express.Router();


router.get("/" , protectRoute, adminRoute , getAllProducts);
router.get("/featured" ,  getFeaturedProducts);
router.get("/category/:category" ,  getProductsByCategory); // if user wants to select shoes for example will get shoes only
router.get("/recommendations" , getRecommendedProducts);
router.post("/" , protectRoute , adminRoute , createProduct); 
router.patch("/:id" , protectRoute , adminRoute , toggleFeaturedProduct); // toggle now to add for featured at home page or unfeature depends.
router.delete("/:id" , protectRoute , adminRoute , deleteProduct); 






export default router;