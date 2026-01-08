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
        writer.writerow(["order_id", "user_email", "total_amount", "items_summary", "status", "created_at", "shipping_address"])

# Ensure uploads directory exists
if not os.path.exists("uploads"):
    os.makedirs("uploads")

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def _set_headers(self, status=200):
        self.send_response(status)
        self.send_header('Content-type', 'application/json')
        self.end_headers()

    def do_GET(self):
        # Store the original path with query parameters
        original_path = self.path
        
        # Construct the file path based on the request path
        file_path = self.path.split('?', 1)[0]  # Remove query parameters for file lookup
        
        print(f"GET request for: {original_path}")
        print(f"File path: {file_path}")
        print(f"File path length: {len(file_path)}")
        print(f"File path last 4 chars: {file_path[-4:] if len(file_path) >= 4 else 'too short'}")
        print(f"File path last 5 chars: {file_path[-5:] if len(file_path) >= 5 else 'too short'}")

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
        print(f"Checking if file path ends with image extension: {file_path.endswith('.jpg') or file_path.endswith('.jpeg')}")
        if file_path.endswith('.html') or file_path.endswith('.css') or file_path.endswith('.js') or file_path.endswith('.jpg') or file_path.endswith('.jpeg') or file_path.endswith('.png') or file_path.endswith('.ico'):
            print("Attempting to serve static file")
            try:
                # Handle uploads directory specifically
                if file_path.startswith('/uploads/'):
                    file_to_open = file_path[1:]  # Remove leading slash
                else:
                    file_to_open = file_path[1:]  # Remove leading slash
                
                print(f"Trying to serve file: {file_to_open}")
                print(f"File exists: {os.path.exists(file_to_open)}")
                print(f"Current working directory: {os.getcwd()}")
                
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
                    elif file_path.endswith('.jpeg'):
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

    def do_POST(self):
        # Handle admin API POST requests
        if self.path.startswith('/api/admin/'):
            self.handle_admin_api()
            return
        
        # File upload endpoint
        elif self.path == '/api/upload':
            self.handle_file_upload()

    def get_public_products(self):
        products = []
        try:
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                for row in reader:
                    products.append(dict(row))
            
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
                for row in reader:
                    products.append(dict(row))
            self._set_headers(200)
            self.wfile.write(json.dumps(products).encode())
        except FileNotFoundError:
            self._set_headers(200)
            self.wfile.write(json.dumps([]).encode())

    def create_product(self):
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            product_data = json.loads(post_data.decode('utf-8'))
            
            # Generate unique ID
            product_id = str(uuid.uuid4())
            product_data['id'] = product_id
            product_data['created_at'] = datetime.now().isoformat()
            
            # Write to CSV
            with open(PRODUCTS_FILE, mode='a', newline='') as file:
                writer = csv.writer(file)
                writer.writerow([
                    product_id,
                    product_data.get('name', ''),
                    product_data.get('category', ''),
                    product_data.get('price', ''),
                    product_data.get('stock', ''),
                    product_data.get('status', 'active'),
                    product_data.get('brand', ''),
                    product_data.get('description', ''),
                    product_data.get('image', ''),
                    product_data.get('created_at', '')
                ])
            
            self._set_headers(201)
            self.wfile.write(json.dumps({"message": "Product created successfully", "product_id": product_id}).encode())
        except Exception as e:
            self._set_headers(500)
            self.wfile.write(json.dumps({"error": str(e)}).encode())

    def update_product(self, product_id):
        try:
            # Read existing products
            products = []
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                for row in reader:
                    products.append(row)
            
            # Find and update the product
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            update_data = json.loads(post_data.decode('utf-8'))
            
            product_found = False
            for product in products:
                if product['id'] == product_id:
                    product.update(update_data)
                    product_found = True
                    break
            
            if not product_found:
                self._set_headers(404)
                self.wfile.write(json.dumps({"error": "Product not found"}).encode())
                return
            
            # Write back to CSV
            with open(PRODUCTS_FILE, mode='w', newline='') as file:
                writer = csv.DictWriter(file, fieldnames=['id', 'name', 'category', 'price', 'stock', 'status', 'brand', 'description', 'image', 'created_at'])
                writer.writeheader()
                writer.writerows(products)
            
            self._set_headers(200)
            self.wfile.write(json.dumps({"message": "Product updated successfully"}).encode())
        except Exception as e:
            self._set_headers(500)
            self.wfile.write(json.dumps({"error": str(e)}).encode())

    def delete_product(self, product_id):
        try:
            # Read existing products
            products = []
            with open(PRODUCTS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                for row in reader:
                    products.append(row)
            
            # Remove the product
            products = [p for p in products if p['id'] != product_id]
            
            # Write back to CSV
            with open(PRODUCTS_FILE, mode='w', newline='') as file:
                writer = csv.DictWriter(file, fieldnames=['id', 'name', 'category', 'price', 'stock', 'status', 'brand', 'description', 'image', 'created_at'])
                writer.writeheader()
                writer.writerows(products)
            
            self._set_headers(200)
            self.wfile.write(json.dumps({"message": "Product deleted successfully"}).encode())
        except Exception as e:
            self._set_headers(500)
            self.wfile.write(json.dumps({"error": str(e)}).encode())

    def get_users(self):
        users = []
        try:
            with open(DB_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                for row in reader:
                    users.append(dict(row))
            self._set_headers(200)
            self.wfile.write(json.dumps(users).encode())
        except FileNotFoundError:
            self._set_headers(200)
            self.wfile.write(json.dumps([]).encode())

    def get_orders(self):
        orders = []
        try:
            with open(ORDERS_FILE, mode='r') as file:
                reader = csv.DictReader(file)
                for row in reader:
                    orders.append(dict(row))
            self._set_headers(200)
            self.wfile.write(json.dumps(orders).encode())
        except FileNotFoundError:
            self._set_headers(200)
            self.wfile.write(json.dumps([]).encode())

print(f"Starting API Server on port {PORT}...")
# Allow reuse address to prevent "Address already in use" errors during restarts
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
    httpd.serve_forever()
