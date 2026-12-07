resource "azurerm_linux_virtual_machine" "servidor" {
  name                            = var.vm_name
  resource_group_name             = data.azurerm_resource_group.proyecto.name
  location                        = var.location
  size                            = var.vm_size
  admin_username                  = var.admin_username
  disable_password_authentication = true
  network_interface_ids           = [azurerm_network_interface.nic.id]
  secure_boot_enabled             = true
  vtpm_enabled                    = true
  tags                            = local.etiquetas

  admin_ssh_key {
    username   = var.admin_username
    public_key = trimspace(var.ssh_public_key)
  }
  os_disk {
    name                 = "os-${var.vm_name}"
    caching              = "ReadWrite"
    storage_account_type = var.os_disk_type
    disk_size_gb         = var.os_disk_size_gb
  }
  source_image_reference {
    publisher = var.image_publisher
    offer     = var.image_offer
    sku       = var.image_sku
    version   = var.image_version
  }
  depends_on = [azurerm_network_interface_security_group_association.firewall]
}
