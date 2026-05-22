"""
Protected API routes — simulated backend services the gateway protects.
"""
from fastapi import APIRouter
import random

router = APIRouter(prefix="/api", tags=["Protected API"])


@router.get("/products")
async def get_products():
    return {
        "products": [
            {"id": 1, "name": "Widget A", "price": 29.99},
            {"id": 2, "name": "Widget B", "price": 49.99},
            {"id": 3, "name": "Widget C", "price": 19.99},
        ]
    }


@router.get("/products/{product_id}")
async def get_product(product_id: int):
    return {
        "id": product_id,
        "name": f"Product {product_id}",
        "price": round(random.random() * 100, 2),
        "description": "Sample product description",
    }


@router.get("/users")
async def get_users():
    return {
        "users": [
            {"id": 1, "name": "John Doe", "email": "john@example.com"},
            {"id": 2, "name": "Jane Smith", "email": "jane@example.com"},
        ]
    }


@router.get("/orders")
async def get_orders():
    return {
        "orders": [
            {"id": 101, "product": "Widget A", "quantity": 2, "total": 59.98},
            {"id": 102, "product": "Widget C", "quantity": 1, "total": 19.99},
        ]
    }


@router.get("/search")
async def search(q: str = ""):
    return {"query": q, "results": [{"id": 1, "title": "Result 1"}, {"id": 2, "title": "Result 2"}]}


@router.get("/categories")
async def get_categories():
    return {"categories": ["Electronics", "Clothing", "Books", "Home", "Sports"]}
