import { Component, Input } from '@angular/core';
import { NgIf } from '@angular/common';

@Component({
    selector: 'app-confirmation-modal',
    templateUrl: './confirmation-modal.component.html',
    styleUrls: ['./confirmation-modal.component.sass'],
    imports: [NgIf]
})
export class ConfirmationModalComponent {
    @Input() message = '';
    @Input() heading = 'Confirmation';
    @Input() noText = 'Cancel';
    @Input() yesText = 'Yes';
    @Input() isDanger = false;
    @Input() disableButton = false;
    @Input() onResolve?: (result: boolean) => void;
}
