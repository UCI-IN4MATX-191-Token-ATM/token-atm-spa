import { Component, inject, output } from '@angular/core';
import { ProcessedRequest } from 'app/data/processed-request';
import type { Student } from 'app/data/student';
import type { StudentRecord } from 'app/data/student-record';
import type { TokenATMConfiguration } from 'app/data/token-atm-configuration';
import { ModalManagerService } from 'app/services/modal-manager.service';
import { StudentRecordManagerService } from 'app/services/student-record-manager.service';
import type { TokenOption } from 'app/token-options/token-option';
import { TokenOptionRegistry } from 'app/token-options/token-option-registry';
import { BsModalService } from 'ngx-bootstrap/modal';
import { PickTokenOptionModalComponent } from '../pick-token-option-modal/pick-token-option-modal.component';
import { readableDate } from 'app/utils/readableDateFormat';

import { CenterDirective } from '../../directives/center.directive';
import { CanvasLoadingToastComponent } from '../canvas-loading-toast/canvas-loading-toast.component';
import { TooltipDirective } from 'ngx-bootstrap/tooltip';
import { FormsModule } from '@angular/forms';
import { CountAndNounPipe } from '../../utils/pluralize';

@Component({
    selector: 'app-student-record-display',
    templateUrl: './student-record-display.component.html',
    styleUrls: ['./student-record-display.component.sass'],
    imports: [CenterDirective, CanvasLoadingToastComponent, TooltipDirective, FormsModule, CountAndNounPipe]
})
export class StudentRecordDisplayComponent {
    private recordManagerService = inject<StudentRecordManagerService>(StudentRecordManagerService);
    private modalManagerService = inject<ModalManagerService>(ModalManagerService);
    private modalService = inject<BsModalService>(BsModalService);
    private tokenOptionRegistry = inject<TokenOptionRegistry>(TokenOptionRegistry);

    configuration?: TokenATMConfiguration;
    student?: Student;
    studentRecord?: StudentRecord;
    tokenAdjustmentCount = 0;
    tokenAdjustmentMessage = '';
    readonly goBack = output<void>();
    logPublished = false;

    public async configureStudent(
        configuration: TokenATMConfiguration,
        student: Student,
        logPublished = false
    ): Promise<void> {
        this.studentRecord = undefined;
        this.tokenAdjustmentCount = 0;
        this.tokenAdjustmentMessage = '';
        this.configuration = configuration;
        this.student = student;
        this.logPublished = logPublished;
        this.studentRecord = await this.recordManagerService.getStudentRecord(this.configuration, this.student);
    }

    formatDate(date: Date): string {
        return readableDate(date, this.configuration?.course?.timeZone);
    }

    async onAddManualChange(): Promise<void> {
        if (!this.configuration || !this.studentRecord) return;
        if (this.tokenAdjustmentCount == null) return;
        if (this.tokenAdjustmentMessage == null) this.tokenAdjustmentMessage = '';
        const [modalRef, result] = await this.modalManagerService.createConfirmationModal(
            `Do you really want to change this student's token balance by ${
                this.tokenAdjustmentCount.toString() +
                (this.tokenAdjustmentMessage == ''
                    ? '?'
                    : ` with the following message?\n${this.tokenAdjustmentMessage}`)
            }`
        );
        if (result) {
            if (modalRef.content) modalRef.content.disableButton = true;
            const nowTime = new Date();
            await this.recordManagerService.logProcessedRequest(
                this.configuration,
                this.studentRecord,
                new ProcessedRequest(
                    this.configuration,
                    -1,
                    'Manual Adjustment',
                    this.studentRecord.student,
                    true,
                    nowTime,
                    nowTime,
                    this.tokenAdjustmentCount,
                    this.tokenAdjustmentMessage
                )
            );
            this.tokenAdjustmentCount = 0;
            this.tokenAdjustmentMessage = '';
        }
        modalRef.hide();
    }

    async onCreateProcessedRequest(): Promise<void> {
        if (!this.configuration || !this.studentRecord) return;
        let promiseResolve;
        const promise = new Promise<TokenOption | undefined>((resolve) => {
            promiseResolve = resolve;
        });
        const modalRef = this.modalService.show(PickTokenOptionModalComponent, {
            initialState: {
                configuration: this.configuration,
                onResolve: promiseResolve,
                filter: (option: TokenOption) => this.tokenOptionRegistry.canCreateRequestByTeacher(option)
            },
            backdrop: 'static',
            keyboard: false
        });
        const result = await promise;
        if (result != undefined) {
            const nowTime = new Date();
            await this.recordManagerService.logProcessedRequest(
                this.configuration,
                this.studentRecord,
                new ProcessedRequest(
                    this.configuration,
                    result.id,
                    result.name,
                    this.studentRecord?.student,
                    true,
                    nowTime,
                    nowTime,
                    result.tokenBalanceChange,
                    'This request was made by an instructor on your behalf.'
                )
            );
        }
        modalRef.hide();
    }

    onGoBack(): void {
        this.goBack.emit();
    }

    get processedRequests(): ProcessedRequest[] | undefined {
        return this.studentRecord?.processedRequests.slice(0).reverse();
    }
}
