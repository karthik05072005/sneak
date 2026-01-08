import http.server
import socketserver
import json
import csv
import os
import uuid
from datetime import datetime
import urllib.parse
import cgi
import io

PORT = 8080
DB_FILE = "users.csv"
ORDERS_FILE = "orders.csv"
PRODUCTS_FILE = "products.csv"

# Initialize DB if not exists
if not os.path.exists(DB_FILE):
    with open(DB_FILE, mode='w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(["id", "name", "email", "phone", "password", "created_at"])

# Initialize Orders DB if not exists
if not os.path.exists(ORDERS_FILE):
    with open(ORDERS_FILE, mode='w', newline='') as file:
        writer = csv.writer(file)
        writer.writerow(["order_id", "user_email", "total_amount", "items_summary", "status", "created_at", "shipping_address"])

# Ensure uploads directory exists
if not os.path.exists("uploads"):
    os.makedirs("uploads")

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def _set_headers(self, status=200):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_OPTIONS(self):
        self._set_headers(200)

    def do_POST(self):
        if self.path == '/api/register':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
            except json.JSONDecodeError:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Invalid JSON"}).encode())
                return

            # Simple validation
            email = data.get('email').lower() if data.get('email') else None
            password = data.get('password')
            name = data.get('name')
            phone = data.get('phone')

            if not email or not password:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Missing fields"}).encode())
                return

            # Check if user exists
            users = []
            try:
                with open(DB_FILE, mode='r') as file:
                    reader = csv.DictReader(file)
                    users = list(reader)
            except FileNotFoundError:
                pass
            
            for user in users:
                if user['email'] == email:
                    self._set_headers(409)
                    self.wfile.write(json.dumps({"error": "User already exists"}).encode())
                    return

            # Add User
            new_id = str(uuid.uuid4())
            created_at = datetime.now().isoformat()
            
            with open(DB_FILE, mode='a', newline='') as file:
                writer = csv.writer(file)
                writer.writerow([new_id, name, email, phone, password, created_at])

            self._set_headers(201)
            self.wfile.write(json.dumps({"message": "User registered successfully", "user": {"id": new_id, "name": name, "email": email}}).encode())

        elif self.path == '/api/login':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data.decode('utf-8'))
            except json.JSONDecodeError:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Invalid JSON"}).encode())
                return
            
            email = data.get('email').lower() if data.get('email') else None
            password = data.get('password')

            if not email or not password:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Missing credentials"}).encode())
                return

            users = []
            try:
                with open(DB_FILE, mode='r') as file:
                    reader = csv.DictReader(file)
                    users = list(reader)
            except FileNotFoundError:
                users = []

            user_found = False
            for user in users:
                if user['email'] == email:
                    user_found = True
                    if user['password'] == password:
                        # Success
                        self._set_headers(200)
                        user_data = {k: v for k, v in user.items() if k != 'password'} # Exclude password
                        self.wfile.write(json.dumps({"message": "Login successful", "user": user_data}).encode())
                        return
                    else:
                        # Invalid Password
                        self._set_headers(401)
                        self.wfile.write(json.dumps({"error": "Incorrect password"}).encode())
                        return
            
            if not user_found:
                 self._set_headers(404)
                 self.wfile.write(json.dumps({"error": "User not found"}).encode())

        elif self.path == '/api/orders':
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            try:
                data = json.loads(post_data.decode('utf-8'))
            except json.JSONDecodeError:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Invalid JSON"}).encode())
                return

            # Order Data
            user_email = data.get('email')
            cart_items = data.get('cart', [])
            shipping_info = data.get('shipping', {})
            total_amount = data.get('total', 0)

            if not user_email or not cart_items:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Missing order data"}).encode())
                return

            # Create Order Record
            order_id = "ORD-" + str(uuid.uuid4())[:8].upper()
            created_at = datetime.now().isoformat()
            status = "Pending Payment" # Initial status
            
            # Summarize items for CSV (e.g., "Airforce 1 (x1), Update... (x2)")
            items_summary = "; ".join([f"{item.get('name')} (Size: {item.get('size')}, Qty: {item.get('quantity')})" for item in cart_items])
            
            # Flatten address
            address_str = f"{shipping_info.get('address')}, {shipping_info.get('city')}, {shipping_info.get('state')} - {shipping_info.get('pincode')}"

            with open(ORDERS_FILE, mode='a', newline='') as file:
                writer = csv.writer(file)
                writer.writerow([order_id, user_email, total_amount, items_summary, status, created_at, address_str])

            self._set_headers(201)
            self.wfile.write(json.dumps({"message": "Order created successfully", "order_id": order_id}).encode())

        # Admin API endpoints
        elif self.path.startswith('/api/admin/'):
            self.handle_admin_api()
        
        # Public API endpoints
        elif self.path == '/api/products':
            self.get_public_products()
        
        # File upload endpoint
        elif self.path == '/api/upload' and self.command == 'POST':
            self.handle_file_upload()

    def handle_admin_api(self):
        # Simple admin authentication (in production, use proper auth)
        # For development, allow all requests
        # if 'Authorization' not in self.headers:
        #     self._set_headers(401)
        #     self.wfile.write(json.dumps({"error": "Unauthorized"}).encode())
        #     return

        # Products API
        if self.path == '/api/admin/products':
            if self.command == 'GET':
                self.get_products()
            elif self.command == 'POST':
                self.create_product()
        elif self.path.startswith('/api/admin/products/') and self.command == 'PUT':
            product_id = self.path.split('/')[-1]
            self.update_product(product_id)
        elif self.path.startswith('/api/admin/products/') and self.command == 'DELETE':
            product_id = self.path.split('/')[-1]
            self.delete_product(product_id)
        
        # Users API
        elif self.path == '/api/admin/users':
            self.get_users()
        
        # Orders API
        elif self.path == '/api/admin/orders':
            self.get_orders()
        else:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Endpoint not found"}).encode())

    def get_products(self):
        products = []
        try:
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                products = list(reader)
        except FileNotFoundError:
            pass
        
        self._set_headers(200)
        self.wfile.write(json.dumps(products).encode())

    def create_product(self):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
        except json.JSONDecodeError:
            self._set_headers(400)
            self.wfile.write(json.dumps({"error": "Invalid JSON"}).encode())
            return

        # Add product
        new_id = str(uuid.uuid4())
        created_at = datetime.now().isoformat()
        
        # Ensure products.csv exists with headers
        if not os.path.exists(PRODUCTS_FILE):
            with open(PRODUCTS_FILE, mode='w', newline='') as file:
                writer = csv.writer(file)
                writer.writerow(["id", "name", "category", "price", "stock", "status", "brand", "description", "image", "created_at"])
        
        with open(PRODUCTS_FILE, mode='a', newline='') as file:
            writer = csv.writer(file)
            writer.writerow([
                new_id,
                data.get('name'),
                data.get('category'),
                data.get('price'),
                data.get('stock'),
                data.get('status', 'active'),
                data.get('brand', ''),
                data.get('description', ''),
                data.get('image', ''),
                created_at
            ])

        self._set_headers(201)
        self.wfile.write(json.dumps({"message": "Product created successfully", "product_id": new_id}).encode())

    def update_product(self, product_id):
        content_length = int(self.headers['Content-Length'])
        post_data = self.rfile.read(content_length)
        
        try:
            data = json.loads(post_data.decode('utf-8'))
        except json.JSONDecodeError:
            self._set_headers(400)
            self.wfile.write(json.dumps({"error": "Invalid JSON"}).encode())
            return

        # Read existing products
        products = []
        try:
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                products = list(reader)
        except FileNotFoundError:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Product not found"}).encode())
            return

        # Find and update product
        product_found = False
        updated_products = []
        for product in products:
            if product['id'] == product_id:
                product_found = True
                product.update({
                    'name': data.get('name', product['name']),
                    'category': data.get('category', product['category']),
                    'price': data.get('price', product['price']),
                    'stock': data.get('stock', product['stock']),
                    'status': data.get('status', product['status']),
                    'brand': data.get('brand', product['brand']),
                    'description': data.get('description', product['description']),
                    'image': data.get('image', product['image'])
                })
            updated_products.append(product)

        if not product_found:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Product not found"}).encode())
            return

        # Write updated products back
        with open(PRODUCTS_FILE, mode='w', newline='') as file:
            writer = csv.DictWriter(file, fieldnames=updated_products[0].keys())
            writer.writeheader()
            writer.writerows(updated_products)

        self._set_headers(200)
        self.wfile.write(json.dumps({"message": "Product updated successfully"}).encode())

    def delete_product(self, product_id):
        # Read existing products
        products = []
        try:
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                products = list(reader)
        except FileNotFoundError:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Product not found"}).encode())
            return

        # Filter out the product to delete
        original_count = len(products)
        products = [p for p in products if p['id'] != product_id]

        if len(products) == original_count:
            self._set_headers(404)
            self.wfile.write(json.dumps({"error": "Product not found"}).encode())
            return

        # Write remaining products back
        with open(PRODUCTS_FILE, mode='w', newline='') as file:
            writer = csv.DictWriter(file, fieldnames=products[0].keys())
            writer.writeheader()
            writer.writerows(products)

        self._set_headers(200)
        self.wfile.write(json.dumps({"message": "Product deleted successfully"}).encode())

    def get_users(self):
        users = []
        try:
            with open(DB_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                users = list(reader)
        except FileNotFoundError:
            pass
        
        # Remove passwords from response
        for user in users:
            if 'password' in user:
                del user['password']
        
        self._set_headers(200)
        self.wfile.write(json.dumps(users).encode())

    def get_orders(self):
        orders = []
        try:
            with open(ORDERS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                orders = list(reader)
        except FileNotFoundError:
            pass
        
        self._set_headers(200)
        self.wfile.write(json.dumps(orders).encode())

    def get_public_products(self):
        products = []
        try:
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                products = list(reader)
            
            # Filter only active products for public view
            active_products = [p for p in products if p.get('status') == 'active']
            
            self._set_headers(200)
            self.wfile.write(json.dumps(active_products).encode())
        except FileNotFoundError:
            self._set_headers(200)
            self.wfile.write(json.dumps([]).encode())

    def handle_file_upload(self):
        try:
            # Use cgi for simpler multipart parsing
            content_type = self.headers.get('Content-Type', '')
            if not content_type.startswith('multipart/form-data'):
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "Content-Type must be multipart/form-data"}).encode())
                return
            
            # Parse multipart data
            form = cgi.FieldStorage(
                fp=self.rfile,
                headers=self.headers,
                environ={'REQUEST_METHOD': 'POST'}
            )
            
            # Get the uploaded file
            if 'image' not in form:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "No image field found"}).encode())
                return
            
            fileitem = form['image']
            if not fileitem.filename:
                self._set_headers(400)
                self.wfile.write(json.dumps({"error": "No file selected"}).encode())
                return
            
            # Generate unique filename
            file_ext = os.path.splitext(fileitem.filename)[1]
            unique_filename = f"{uuid.uuid4()}{file_ext}"
            file_path = os.path.join("uploads", unique_filename)
            
            # Save file
            with open(file_path, 'wb') as f:
                f.write(fileitem.file.read())
            
            # Return file URL
            file_url = f"/uploads/{unique_filename}"
            self._set_headers(200)
            self.wfile.write(json.dumps({"filename": unique_filename, "url": file_url}).encode())
            print(f"File uploaded successfully: {unique_filename}")
            
        except Exception as e:
            print(f"Upload error: {str(e)}")
            self._set_headers(500)
            self.wfile.write(json.dumps({"error": f"Upload failed: {str(e)}"}).encode())

    
def handle_file_upload(self):
    try:
        # Use cgi for simpler multipart parsing
        content_type = self.headers.get('Content-Type', '')
        if not content_type.startswith('multipart/form-data'):
            self._set_headers(400)
            self.wfile.write(json.dumps({"error": "Content-Type must be multipart/form-data"}).encode())
            return
        
        # Parse multipart data
        form = cgi.FieldStorage(
            fp=self.rfile,
            headers=self.headers,
            environ={'REQUEST_METHOD': 'POST'}
        )
        
        # Get the uploaded file
        if 'image' not in form:
            self._set_headers(400)
            self.wfile.write(json.dumps({"error": "No image field found"}).encode())
            return
        
        fileitem = form['image']
        if not fileitem.filename:
            self._set_headers(400)
            self.wfile.write(json.dumps({"error": "No file selected"}).encode())
            return
        
        # Generate unique filename
        file_ext = os.path.splitext(fileitem.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_ext}"
        file_path = os.path.join("uploads", unique_filename)
        
        # Save file
        with open(file_path, 'wb') as f:
            f.write(fileitem.file.read())
        
        # Return file URL
        file_url = f"/uploads/{unique_filename}"
        self._set_headers(200)
        self.wfile.write(json.dumps({"filename": unique_filename, "url": file_url}).encode())
        print(f"File uploaded successfully: {unique_filename}")
        
    except Exception as e:
        print(f"Upload error: {str(e)}")
        self._set_headers(500)
        self.wfile.write(json.dumps({"error": f"Upload failed: {str(e)}"}).encode())

def do_GET(self):
    # Store the original path with query parameters
    original_path = self.path
    
    # Construct the file path based on the request path
    file_path = self.path.split('?', 1)[0]  # Remove query parameters for file lookup
    
    print(f"GET request for: {original_path}")
    print(f"File path: {file_path}")
    print(f"File path ends with image extension: {file_path.endswith('.jpg')}")

    if file_path == '/' or file_path == '/index.html':
        file_path = '/code.html'
    
    # Handle directory requests - serve index.html
    if file_path.endswith('/'):
        file_path += 'index.html'
    
    # Handle admin API GET requests
    if file_path.startswith('/api/admin/'):
        self.handle_admin_api()
        return
    
    # Handle public API GET requests
    if file_path == '/api/products':
        self.get_public_products()
        return
    
    # Serve static files
    if file_path.endswith('.html') or file_path.endswith('.css') or file_path.endswith('.js') or file_path.endswith('.jpg') or file_path.endswith('.png') or file_path.endswith('.ico'):
        print(f"Attempting to serve static file: {file_path}")
        try:
            # Handle uploads directory specifically
            if file_path.startswith('/uploads/'):
                file_to_open = file_path[1:]  # Remove leading slash
            else:
                file_to_open = file_path[1:]  # Remove leading slash
            
            print(f"Trying to serve file: {file_to_open}")
            print(f"File exists: {os.path.exists(file_to_open)}")
            
            with open(file_to_open, 'rb') as file:
                self.send_response(200)
                if file_path.endswith('.html'):
                    self.send_header('Content-Type', 'text/html')
                    # Add a script to inject query parameters for HTML files
                    if '?' in original_path:
                        content = file.read().decode('utf-8')
                        # Inject a script to preserve the original URL
                        script = f'<script>window.originalPath = "{original_path}";</script>'
                        content = content.replace('</head>', f'{script}</head>')
                        self.end_headers()
                        self.wfile.write(content.encode())
                        return
                elif file_path.endswith('.css'):
                    self.send_header('Content-Type', 'text/css')
                elif file_path.endswith('.js'):
                    self.send_header('Content-Type', 'application/javascript')
                elif file_path.endswith('.jpg'):
                    self.send_header('Content-Type', 'image/jpeg')
                elif file_path.endswith('.png'):
                    self.send_header('Content-Type', 'image/png')
                elif file_path.endswith('.ico'):
                    self.send_header('Content-Type', 'image/x-icon')
                self.end_headers()
                self.wfile.write(file.read())
        except FileNotFoundError:
            self.send_error(404)
        else:
            self.send_error(404)

print(f"Starting API Server on port {PORT}...")
# Allow reuse address to prevent "Address already in use" errors during restarts
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
    httpd.serve_forever()
