import { api } from "./api";
import type { Category, Paged, Product } from "@/types";

export interface ProductInput {
  categoryId: string;
  name: string;
  description?: string;
  pricePerUnit: number;
  unit: string;
  quantityAvailable: number;
  imageUrls: string[];
  region?: string;
  status?: string;
}

export const fetchCategories = () => api.get("/products/categories").then((r) => r.data as Category[]);

export const fetchProducts = (params: Record<string, string | number | undefined>) =>
  api.get("/products", { params }).then((r) => r.data as Paged<Product>);

export const fetchProduct = (id: string) => api.get(`/products/${id}`).then((r) => r.data as Product);
export const createProduct = (d: ProductInput) => api.post("/products", d).then((r) => r.data as Product);
export const updateProduct = (id: string, d: Partial<ProductInput>) => api.put(`/products/${id}`, d).then((r) => r.data as Product);
export const deleteProduct = (id: string) => api.delete(`/products/${id}`).then((r) => r.data as { hidden: boolean });
