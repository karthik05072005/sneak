from PIL import Image

def process_skybox():
    input_path = "bluesky.jpg"
    output_path = "bluesky_360.jpg"
    
    print(f"Opening {input_path}...")
    img = Image.open(input_path)
    width, height = img.size
    print(f"Original Dimensions: {width}x{height}")
    
    # Calculate target dimensions for 2:1 aspect ratio
    target_width = width
    target_height = int(width / 2)
    
    print(f"Target Dimensions: {target_width}x{target_height}")
    
    # Create new blank image
    new_img = Image.new("RGB", (target_width, target_height))
    
    # Calculate paste position (vertical center)
    paste_y = (target_height - height) // 2
    
    # Paste the original image
    new_img.paste(img, (0, paste_y))
    
    # Fill the top pole (stretch top row)
    top_pixel_row = img.crop((0, 0, width, 1))
    top_fill = top_pixel_row.resize((width, paste_y), resample=Image.NEAREST)
    new_img.paste(top_fill, (0, 0))
    
    # Fill the bottom pole (stretch bottom row)
    bottom_pixel_row = img.crop((0, height - 1, width, height))
    bottom_fill = bottom_pixel_row.resize((width, target_height - (paste_y + height)), resample=Image.NEAREST)
    new_img.paste(bottom_fill, (0, paste_y + height))
    
    print(f"Saving to {output_path}...")
    new_img.save(output_path, quality=95)
    print("Done!")

if __name__ == "__main__":
    process_skybox()
