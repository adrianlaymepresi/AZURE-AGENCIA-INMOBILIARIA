provider "azurerm" {
  features {
    virtual_machine {
      delete_os_disk_on_deletion = true
    }
    resource_group {
      prevent_deletion_if_contains_resources = true
    }
  }
  resource_provider_registrations = "none"
  use_oidc                        = true
}

data "azurerm_resource_group" "proyecto" {
  name = var.resource_group_name
}

locals {
  etiquetas = {
    proyecto = "legacy-prime-azure"
    gestion  = "terraform"
  }
}
