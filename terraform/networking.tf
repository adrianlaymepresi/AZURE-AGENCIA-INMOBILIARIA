resource "azurerm_virtual_network" "red" {
  name                = var.vnet_name
  location            = var.location
  resource_group_name = data.azurerm_resource_group.proyecto.name
  address_space       = [var.vnet_cidr]
  tags                = local.etiquetas
}

resource "azurerm_subnet" "aplicaciones" {
  name                 = var.subnet_name
  resource_group_name  = data.azurerm_resource_group.proyecto.name
  virtual_network_name = azurerm_virtual_network.red.name
  address_prefixes     = [var.subnet_cidr]
  default_outbound_access_enabled = false
}

resource "azurerm_network_security_group" "firewall" {
  name                = var.nsg_name
  location            = var.location
  resource_group_name = data.azurerm_resource_group.proyecto.name
  tags                = local.etiquetas
}

# Reglas separadas: el runner agrega y elimina una regla SSH temporal fuera de Terraform.
resource "azurerm_network_security_rule" "web" {
  for_each = { http = 80, https = 443 }
  name = each.key
  priority = each.value == 80 ? 100 : 110
  direction = "Inbound"
  access = "Allow"
  protocol = "Tcp"
  source_port_range = "*"
  destination_port_range = tostring(each.value)
  source_address_prefix = "Internet"
  destination_address_prefix = "*"
  resource_group_name = data.azurerm_resource_group.proyecto.name
  network_security_group_name = azurerm_network_security_group.firewall.name
}

resource "azurerm_public_ip" "web" {
  for_each = { publica = var.dns_label_publica, admin = var.dns_label_admin }
  name                = "pip-${var.vm_name}-${each.key}"
  resource_group_name = data.azurerm_resource_group.proyecto.name
  location            = var.location
  allocation_method   = "Static"
  sku                 = "Standard"
  sku_tier            = "Regional"
  ip_version          = "IPv4"
  domain_name_label   = each.value
  tags                = local.etiquetas
}

resource "azurerm_network_interface" "nic" {
  name                = "nic-${var.vm_name}"
  location            = var.location
  resource_group_name = data.azurerm_resource_group.proyecto.name
  tags                = local.etiquetas
  ip_configuration {
    name                          = "publica"
    primary                       = true
    subnet_id                     = azurerm_subnet.aplicaciones.id
    private_ip_address_allocation = "Static"
    private_ip_address            = cidrhost(var.subnet_cidr, 4)
    public_ip_address_id          = azurerm_public_ip.web["publica"].id
  }
  ip_configuration {
    name                          = "admin"
    primary                       = false
    subnet_id                     = azurerm_subnet.aplicaciones.id
    private_ip_address_allocation = "Static"
    private_ip_address            = cidrhost(var.subnet_cidr, 5)
    public_ip_address_id          = azurerm_public_ip.web["admin"].id
  }
}

resource "azurerm_network_interface_security_group_association" "firewall" {
  network_interface_id      = azurerm_network_interface.nic.id
  network_security_group_id = azurerm_network_security_group.firewall.id
}
