#!/usr/bin/env python3
import time
import sys
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

try:
    print("🚀 Starting POS App Navigation Test...\n")
    
    # Setup Chrome
    service = Service(ChromeDriverManager().install())
    options = webdriver.ChromeOptions()
    options.add_argument('--disable-blink-features=AutomationControlled')
    driver = webdriver.Chrome(service=service, options=options)
    
    # Open app
    url = 'http://localhost:8000/pos-app/index.html'
    print(f'📂 Opening: {url}')
    driver.get(url)
    
    # Wait for load
    print('⏳ Waiting 5 seconds for page to load...')
    time.sleep(5)
    
    print("\n" + "="*60)
    print("NAVIGATION TEST RESULTS")
    print("="*60)
    
    # Check nav links
    nav_links = driver.find_elements(By.CLASS_NAME, 'nav-link')
    print(f"\n✓ Found {len(nav_links)} nav links:")
    for link in nav_links:
        print(f"  • {link.get_attribute('data-page')}")
    
    # Check pages
    pages = driver.find_elements(By.CSS_SELECTOR, '.page')
    print(f"\n✓ Found {len(pages)} pages:")
    for page in pages:
        active = " (ACTIVE)" if "active" in page.get_attribute('class') else ""
        print(f"  • {page.get_attribute('id')}{active}")
    
    # Test clicks
    test_pages = ['sales', 'products', 'expenses', 'dashboard']
    
    for page_name in test_pages:
        print(f"\n{'─'*60}")
        print(f"Testing: Click {page_name.upper()}")
        print('─'*60)
        
        try:
            # Find and click
            link = driver.find_element(By.CSS_SELECTOR, f'a[data-page="{page_name}"]')
            print(f"🖱️  Clicking '{page_name}'...")
            link.click()
            
            time.sleep(2)
            
            # Check result
            active = driver.find_element(By.CSS_SELECTOR, '.page.active')
            active_id = active.get_attribute('id')
            expected_id = f'{page_name}-page'
            
            if active_id == expected_id:
                print(f"✅ SUCCESS: Page changed to {active_id}")
            else:
                print(f"❌ FAILED: Expected {expected_id}, got {active_id}")
        
        except Exception as e:
            print(f"❌ ERROR: {e}")
    
    print("\n" + "="*60)
    print("✓ Test completed!")
    print("="*60 + "\n")
    
    driver.quit()

except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
