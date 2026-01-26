import frappe
import subprocess

@frappe.whitelist()
def restart_whatsapp_service():
    """
    Restarts the WhatsApp Node.js service by killing the process.
    Supervisor or PM2 is expected to auto-restart it.
    """
    try:
        # Use pkill to find and kill the node process running index.js
        # We filter by the full command line to avoid killing other node processes
        subprocess.run(['pkill', '-f', 'node index.js'], check=True)
        return {"status": "success", "message": "Service restart initiated"}
    except subprocess.CalledProcessError:
        # pkill returns non-zero if no process matched, which basically means it's already stopped
        # so we can consider this a "success" in terms of ensuring it's not running
        return {"status": "success", "message": "Service was not running"}
    except Exception as e:
        frappe.log_error(f"Error restarting WhatsApp service: {str(e)}")
        return {"status": "error", "message": str(e)}
