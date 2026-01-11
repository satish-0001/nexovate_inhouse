import frappe

def get_context(context):
    context.parents = [{"name": "Home", "route": "/"}]
    try:
        context.customers = frappe.get_all("Nexovate Customer", fields=["customer_name", "company", "email_address"])
    except Exception:
        context.customers = []

@frappe.whitelist(allow_guest=True)
def create_customer(customer_name, email_address, company=None, billing_address=None):
    if not customer_name or not email_address:
        frappe.throw("Customer Name and Email Address are required")
    
    # Check for duplicate
    # If table doesn't exist, this might fail, so we should handle it or let it fail (frappe handles 500)
    # But usually we want to migrate first.
    existing = frappe.db.exists("Nexovate Customer", {"email_address": email_address})
    if existing:
        frappe.throw("Customer with this email already exists")

    doc = frappe.get_doc({
        "doctype": "Nexovate Customer",
        "customer_name": customer_name,
        "company": company,
        "email_address": email_address,
        "billing_address": billing_address
    })
    doc.insert(ignore_permissions=True)
    return doc.name
