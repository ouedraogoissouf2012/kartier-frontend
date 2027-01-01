import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { BoiteRevueComponent, DonneesBoiteRevue } from './components/boite-revue.component';
import { DemandeEvaluee } from './demande-evaluee';

/**
 * Ouvre l'évaluation d'une demande terminée. `dialog` doit être le MatDialog de la PAGE (page qui importe
 * `MatDialogModule`) : la boîte est alors créée dans l'environnement de la route, où le port des revues est lié
 * (`provideDepotRevue()`). Le MatDialog racine ne le trouverait pas (NullInjectorError sur le vrai build, #5).
 */
export function ouvrirRevue(dialog: MatDialog, demande: DemandeEvaluee): MatDialogRef<BoiteRevueComponent, void> {
  return dialog.open<BoiteRevueComponent, DonneesBoiteRevue, void>(BoiteRevueComponent, {
    data: { demande },
    width: '560px',
    maxWidth: 'calc(100vw - 32px)',
    // Le titre « Évaluation » reçoit le focus : il est lu, puis la tabulation mène à la saisie.
    autoFocus: 'first-heading',
    restoreFocus: true,
  });
}
