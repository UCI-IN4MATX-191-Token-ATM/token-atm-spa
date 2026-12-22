import { QuestionProService } from './question-pro.service';
import { AxiosService } from './axios.service';
import { TestBed } from '@angular/core/testing';

describe('QuestionProService', () => {
    let service: QuestionProService;
    let axiosServiceSpy: jasmine.SpyObj<AxiosService>;

    beforeEach(async () => {
        const spy = jasmine.createSpyObj<AxiosService>('AxiosService', ['request']);

        TestBed.configureTestingModule({
            // Provide both the service-to-test and its (spy) dependency
            providers: [QuestionProService, { provide: AxiosService, useValue: spy }]
        });

        service = TestBed.inject(QuestionProService);
        axiosServiceSpy = TestBed.inject(AxiosService) as jasmine.SpyObj<AxiosService>;

        // Configure Credentials
        await service.configureCredential({
            questionProEnv: 'test',
            questionProUserId: 'null',
            questionProAPIKey: 'null'
        });
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
        expect(axiosServiceSpy).toBeTruthy();
    });

    describe('Testing Survey Response Collection', () => {
        it('Non- 413 and 404 Errors are passed on', async () => {
            axiosServiceSpy.request.and.returnValue(Promise.reject(new Error('Some Random Error')));

            await expectAsync(
                service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
            ).toBeRejectedWithError(Error, 'Some Random Error');
        });

        it('404 Response short-circuits & doesn’t throw error', async () => {
            const http_404 = {
                isAxiosError: true,
                response: { status: 404 }
            };

            axiosServiceSpy.request.and.returnValue(Promise.reject(http_404));

            await expectAsync(
                service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
            ).not.toBeRejectedWithError();
            expect(axiosServiceSpy.request).toHaveBeenCalledTimes(1);
        });

        describe('413 Response Errors', () => {
            const http_413 = {
                isAxiosError: true,
                response: { status: 413, data: { response: { error: { httpStatusCode: 413, message: '' } } } }
            };
            const MAX_ATTEMPTS = 3;
            it('Reaching upper bound of retries throws error', async () => {
                axiosServiceSpy.request.and.returnValue(Promise.reject(http_413));

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeRejectedWithError();
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(MAX_ATTEMPTS);
            });

            it('Single retry defaults to halving page size', async () => {
                axiosServiceSpy.request.and.returnValues(
                    Promise.reject(http_413),
                    Promise.resolve({ data: { response: [''] } })
                );

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeResolved();
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(2);
                expect(axiosServiceSpy.request.calls.mostRecent().args[0].params.perPage).toBe(500);
            });

            it('Double retry defaults to quartering page size', async () => {
                axiosServiceSpy.request.and.returnValues(
                    Promise.reject(http_413),
                    Promise.reject(http_413),
                    Promise.resolve({ data: { response: ['', ''] } })
                );

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeResolved();
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(3);
                expect(axiosServiceSpy.request.calls.mostRecent().args[0].params.perPage).toBe(250);
            });

            const message_413 = (message: string): typeof http_413 => {
                const result = structuredClone(http_413);
                result.response.data.response.error.message = message;
                return result;
            };
            it('Retry page size with largest suggested number', async () => {
                axiosServiceSpy.request.and.returnValues(
                    Promise.reject(message_413('1, 5, text text, 80.00, 100, text 750.1')),
                    Promise.resolve({ data: { response: [''] } })
                );

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeResolved();
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(2);
                expect(axiosServiceSpy.request.calls.mostRecent().args[0].params.perPage).toBe(750);
            });

            it('Retry page size is constrained by previous sizes', async () => {
                axiosServiceSpy.request.and.returnValues(
                    Promise.reject(http_413),
                    Promise.reject(message_413('1, 5, text text, 80.00, 100, text 750.1')),
                    Promise.resolve({ data: { response: [''] } })
                );

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeResolved();
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(3);
                expect(axiosServiceSpy.request.calls.mostRecent().args[0].params.perPage).toBe(100);
            });

            it('Retry page size won’t except 0 as a suggestion', async () => {
                axiosServiceSpy.request.and.returnValues(
                    Promise.reject(http_413),
                    Promise.reject(message_413('0, 0000, 0000, 0000000')),
                    Promise.resolve({ data: { response: [''] } })
                );

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeResolved();
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(3);
                expect(axiosServiceSpy.request.calls.mostRecent().args[0].params.perPage).toBe(250);
            });

            it('Error after a 413 is noted', async () => {
                axiosServiceSpy.request.and.returnValues(Promise.reject(http_413), Promise.reject('Some Random Error'));

                await expectAsync(
                    service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1')
                ).toBeRejectedWithError(
                    Error,
                    'Error occurred while attempting to handle QuestionPro Responses Page Size Change (Attempt: 2)'
                );
            });

            it('Error causes from previous retries are collected', async () => {
                const mes1 = '1, 5, text text, 80.00, 100, text 750.1';
                const mes3 = 'Non-Digit containing message';
                const pageMes = 'QuestionPro Page Size Too Large';
                axiosServiceSpy.request.and.returnValues(
                    Promise.reject(message_413(mes1)), // Returned after Page Size: 1000
                    Promise.reject(http_413), // Returned after Page Size: 750
                    Promise.reject(message_413(mes3)) // Returned after Page Size 375
                );

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                let error: any;
                try {
                    await service.checkParticipation('1', { type: 'customVariable', variableName: 'custom4' }, '1');
                } catch (e: unknown) {
                    error = e;
                }

                // Outer Error Wrapper
                expect(error).toBeTruthy();
                expect(error?.cause).toBeTruthy();
                expect(error?.message).toEqual(
                    `Failed to handle QuestionPro Responses Page Size Change in ${MAX_ATTEMPTS} attempts`
                );

                // Inner Retry Errors
                expect(error?.cause?.previous?.message).toEqual(pageMes);
                expect(error?.cause?.previous?.cause?.error).toEqual(message_413(mes3));
                expect(error?.cause?.previous?.cause?.previous?.message).toEqual(pageMes);
                expect(error?.cause?.previous?.cause?.previous?.cause?.error).toEqual(http_413);
                expect(error?.cause?.previous?.cause?.previous?.cause?.previous?.message).toEqual(pageMes);
                expect(error?.cause?.previous?.cause?.previous?.cause?.previous?.cause?.error).toEqual(
                    message_413(mes1)
                );

                // Axios Service Request Double Check
                expect(axiosServiceSpy.request).toHaveBeenCalledTimes(3);
                expect(axiosServiceSpy.request.calls.mostRecent().args[0].params.perPage).toBe(375);
            });
        });
    });
});
