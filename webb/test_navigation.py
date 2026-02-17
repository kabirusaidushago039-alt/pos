#!/usr/bin/env python3
"""
Test the navigation functionality of the POS app using Selenium
"""

import time
import sys

try:
    from selenium import webdriver
    from selenium.webdriver.common.by import By
    from selenium.webdriver.chrome.service import Service
    from webdriver_manager.chrome import ChromeDriverManager
    
    print("✓ Starting browser automation test...\n")
    
    # Setup Chrome driver with webdriver-manager
    service = Service(ChromeDriverManager().install())
    options = webdriver.ChromeOptions()
    options.add_argument('--disable-blink-features=AutomationControlled')
    
    driver = webdriver.Chrome(service=service, options=options)
    
    try:
        # Open the app
        url = 'http://localhost:8000/pos-app/index.html'
        print(f'📂 Opening: {url}')
        driver.get(url)
        
        # Wait for page to load
        print('⏳ Waiting for page to load (5 seconds)...')
        time.sleep(5)
        
        print('\n' + '='*60)
        print('NAVIGATION TEST RESULTS')
        print('='*60)
        
        # Check if nav links exist
        nav_links = driver.find_elements(By.CLASS_NAME, 'nav-link')
        print(f'\n✓ Found {len(nav_links)} nav links in the DOM')
        
        if len(nav_links) > 0:
            for i, link in enumerate(nav_links):
                page_id = link.get_attribute('data-page')
                print(f'    [{i}] data-page="{page_id}"')
        else:
            print('    ❌ ERROR: No nav links found!')
        
        # Check initial active page
        try:
            active_page = driver.find_element(By.CSS_SELECTOR, '.page.active')
            initial_page = active_page.get_attribute('id')
            print(f'\n✓ Initial active page: {initial_page}')
        except:
            print('\n❌ No active page found!')
            sys.exit(1)
        
        # Display all pages
        all_pages = driver.find_elements(By.CSS_SELECTOR, '.page')
        print(f'\n✓ Total pages in DOM: {len(all_pages)}')
        
        # Test navigation - click on Sales
        print('\n' + '-'*50)
        print('TEST 1: Click Sales link')
        print('-'*50)
        
        try:
            sales_link = driver.find_element(By.CSS_SELECTOR, 'a[data-page="sales"]')
            print('🖱️  Clicking Sales link...')
            sales_link.click()
            
            time.sleep(2)
            
            # Check if page changed
            active_page = driver.find_element(By.CSS_SELECTOR, '.page.active')
            current_page = active_page.get_attribute('id')
            
            print(f'✓ Active page after click: {current_page}')
            
            if current_page == 'sales-page':
                print('✅ NAVIGATION WORKS! Page changed to Sales')
            else:
                print(f'❌ NAVIGATION FAILED - Expected "sales-page", got "{current_page}"')
                
        except Exception as e:
            print(f'❌ Error during Sales click test: {e}')
        
        # Test navigation - click on Products
        print('\n' + '-'*50)
        print('TEST 2: Click Products link')
        print('-'*50)
        
        try:
            products_link = driver.find_element(By.CSS_SELECTOR, 'a[data-page="products"]')
            print('🖱️  Clicking Products link...')
            products_link.click()
            
            time.sleep(2)
            
            # Check if page changed
            active_page = driver.find_element(By.CSS_SELECTOR, '.page.active')
            current_page = active_page.get_attribute('id')
            
            print(f'✓ Active page after click: {current_page}')
            
            if current_page == 'products-page':
                print('✅ NAVIGATION WORKS! Page changed to Products')
            else:
                print(f'❌ NAVIGATION FAILED - Expected "products-page", got "{current_page}"')
                
        except Exception as e:
            print(f'❌ Error during Products click test: {e}')
        
        # Test navigation - click on Settings
        print('\n' + '-'*50)
        print('TEST 3: Click Settings link')
        print('-'*50)
        
        try:
            settings_link = driver.find_element(By.CSS_SELECTOR, 'a[data-page="settings"]')
            print('🖱️  Clicking Settings link...')
            settings_link.click()
            
            time.sleep(2)
            
            # Check if page changed
            active_page = driver.find_element(By.CSS_SELECTOR, '.page.active')
            current_page = active_page.get_attribute('id')
            
            print(f'✓ Active page after click: {current_page}')
            
            if current_page == 'settings-page':
                print('✅ NAVIGATION WORKS! Page changed to Settings')
            else:
                print(f'❌ NAVIGATION FAILED - Expected "settings-page", got "{current_page}"')
                
        except Exception as e:
            print(f'❌ Error during Settings click test: {e}')
        
        time.sleep(2)
        print('\n' + '='*50)
        print('✓ Test completed!')
        print('='*50)
        
    finally:
        driver.quit()

except ImportError:
    print('❌ Selenium not installed')
    print('Install with: pip install selenium')
    sys.exit(1)
except Exception as e:
    print(f'❌ Error: {e}')
    import traceback
    traceback.print_exc()
    sys.exit(1)
