import frappe
from frappe.model.document import Document


def execute():
    if frappe.db.exists("DocType", "Nexovate Customer"):
        return

    doc = frappe.get_doc({
        "doctype": "DocType",
        "name": "Nexovate Customer",
        "module": "Nexovate",
        "custom": 1,
        "issingle": 0,
        "autoname": "format:CUST-{YYYY}-{#####}",
        "index_web_pages_for_search": 1,
        "track_changes": 1,
        "engine": "InnoDB",
        "sort_field": "modified",
        "sort_order": "DESC",

        "fields": [
            {
                "fieldname": "customer_name",
                "label": "Customer Name",
                "fieldtype": "Data",
                "reqd": 1,
                "in_list_view": 1
            },
            {
                "fieldname": "company",
                "label": "Company",
                "fieldtype": "Data"
            },
            {
                "fieldname": "email_address",
                "label": "Email Address",
                "fieldtype": "Data",
                "reqd": 1,
                "in_list_view": 1,
                "options": "Email"
            },
            {
                "fieldname": "billing_address",
                "label": "Billing Address",
                "fieldtype": "Small Text"
            }
        ],

        "permissions": [
            {
                "role": "System Manager",
                "read": 1,
                "write": 1,
                "create": 1,
                "delete": 1,
                "email": 1,
                "export": 1,
                "print": 1,
                "report": 1,
                "share": 1
            }
        ]
    })

    doc.insert(ignore_permissions=True)
    frappe.db.commit()
