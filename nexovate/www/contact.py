import frappe

def get_context(context):
    context.parents = [{"name": "Home", "route": "/"}]

@frappe.whitelist(allow_guest=True)
def submit_contact_form(full_name, email, message):
    if not full_name or not email or not message:
        frappe.throw("All names, email, and message are required")
    
    doc = frappe.get_doc({
        "doctype": "Nexovate Contact",
        "full_name": full_name,
        "email": email,
        "message": message
    })
    doc.insert(ignore_permissions=True)
    return doc.name
